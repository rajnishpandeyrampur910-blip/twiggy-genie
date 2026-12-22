import "server-only";
import { randomBytes } from "node:crypto";
import type { Prisma, GroupCart } from "@prisma/client";
import type { UserContext } from "./auth";
import { cartRows, cartView, commerceTransaction, currentUser, getMenu, validateCart } from "./commerce";
import { CommerceError } from "./errors";
import { enforceBudget, enforceDish, enforceOpen, sanitizeCatalogName } from "./guardrails";
import { groupBaseline, groupEntries, type GroupCartView, type GroupEntry } from "./group-cart-types";
import { prisma } from "./prisma";

type Tx = Prisma.TransactionClient;
const ttl = 24 * 60 * 60 * 1000;
function entriesOf(group: GroupCart) { return groupEntries.parse(group.itemsSnapshot); }
function ensureActive(group: GroupCart) {
  if (group.expiresAt <= new Date()) throw new CommerceError(410, "GROUP_EXPIRED", "This shared cart has expired.");
}
async function findGroup(tx: Tx, token: string) {
  if (!/^[a-f0-9]{64}$/.test(token)) throw new CommerceError(404, "GROUP_NOT_FOUND", "Shared cart not found.");
  const group = await tx.groupCart.findUnique({ where: { token } });
  if (!group) throw new CommerceError(404, "GROUP_NOT_FOUND", "Shared cart not found.");
  ensureActive(group);
  return group;
}
function baseline(rows: Awaited<ReturnType<typeof cartRows>>) {
  return rows.map((row) => ({ dishId: row.dishId, quantity: row.quantity })).sort((a, b) => a.dishId.localeCompare(b.dishId));
}
function aggregate(entries: GroupEntry[]) {
  const quantities = new Map<string, number>();
  for (const item of entries) quantities.set(item.dishId, (quantities.get(item.dishId) ?? 0) + item.quantity);
  return [...quantities].map(([dishId, quantity]) => ({ dishId, quantity })).sort((a, b) => a.dishId.localeCompare(b.dishId));
}
async function validateEntries(tx: Tx, group: GroupCart, entries: GroupEntry[], viewer?: UserContext | null) {
  const owner = await currentUser(tx, group.ownerId);
  const quantities = aggregate(entries);
  if (quantities.some((i) => i.quantity > 99)) throw new CommerceError(409, "QUANTITY_LIMIT", "A dish cannot exceed 99 units.");
  const dishes = await tx.dish.findMany({ where: { id: { in: quantities.map((i) => i.dishId) } }, include: { restaurant: true } });
  if (dishes.length !== quantities.length) throw new CommerceError(409, "DISH_NOT_FOUND", "A shared dish is no longer available.");
  let total = 0;
  for (const dish of dishes) {
    if (dish.restaurantId !== group.restaurantId) throw new CommerceError(409, "CART_RESTAURANT_CONFLICT", "Shared carts use one restaurant.");
    enforceOpen(dish.restaurant); enforceDish(owner, dish);
    if (viewer) enforceDish(viewer, dish);
    total += dish.price * quantities.find((i) => i.dishId === dish.id)!.quantity;
  }
  enforceBudget(total, owner);
  return { dishes, total, owner };
}

export async function createGroupCart(user: UserContext) {
  return commerceTransaction(async (tx) => {
    const fresh = await currentUser(tx, user.id);
    const rows = await cartRows(tx, user.id);
    if (!rows.length) throw new CommerceError(409, "EMPTY_CART", "Add a dish before sharing your cart.");
    validateCart(rows, fresh); enforceBudget(cartView(rows).subtotal, fresh);
    const initial = baseline(rows);
    const name = sanitizeCatalogName(fresh.name, "Host").slice(0, 60);
    const group = await tx.groupCart.create({ data: {
      token: randomBytes(32).toString("hex"), ownerId: user.id, restaurantId: rows[0].restaurantId,
      itemsSnapshot: initial.map((i) => ({ ...i, contributor: name })), baselineSnapshot: initial,
      expiresAt: new Date(Date.now() + ttl),
    } });
    return { token: group.token, expiresAt: group.expiresAt.toISOString() };
  });
}

export async function groupCartView(token: string, viewer: UserContext | null): Promise<GroupCartView> {
  const group = await findGroup(prisma, token);
  const entries = entriesOf(group);
  const { dishes, total, owner } = await validateEntries(prisma, group, entries, viewer);
  const menu = await getMenu(owner, group.restaurantId);
  const viewerMenu = viewer && viewer.id !== owner.id ? new Set((await getMenu(viewer, group.restaurantId)).dishes.map((d) => d.id)) : null;
  return {
    restaurant: { id: menu.restaurant.id, name: menu.restaurant.name },
    items: entries.map((item) => {
      const dish = dishes.find((d) => d.id === item.dishId)!;
      return { ...item, name: sanitizeCatalogName(dish.name, "Dish " + dish.id), subtotal: dish.price * item.quantity };
    }),
    menu: menu.dishes.filter((d) => !viewerMenu || viewerMenu.has(d.id)).map(({ id, name, price }) => ({ id, name, price })),
    total, expiresAt: group.expiresAt.toISOString(), closed: group.closed, isOwner: viewer?.id === group.ownerId,
  };
}

export async function addGroupItem(token: string, input: { dishId: string; quantity: number; name: string }, viewer: UserContext | null) {
  await commerceTransaction(async (tx) => {
    const group = await findGroup(tx, token);
    if (group.closed) throw new CommerceError(409, "GROUP_CLOSED", "This shared cart has been moved to checkout.");
    const name = sanitizeCatalogName(viewer?.name ?? input.name, "Guest").slice(0, 60);
    const entries = entriesOf(group);
    const existing = entries.find((i) => i.dishId === input.dishId && i.contributor === name);
    if (existing) existing.quantity += input.quantity;
    else entries.push({ dishId: input.dishId, quantity: input.quantity, contributor: name });
    if (entries.length > 40) throw new CommerceError(409, "GROUP_FULL", "This shared cart has too many entries.");
    await validateEntries(tx, group, entries, viewer);
    const updated = await tx.groupCart.updateMany({
      where: { id: group.id, version: group.version, closed: false, expiresAt: { gt: new Date() } },
      data: { itemsSnapshot: entries, version: { increment: 1 } },
    });
    if (updated.count !== 1) throw new CommerceError(409, "GROUP_CHANGED", "The shared cart changed. Please try again.");
  });
  return groupCartView(token, viewer);
}

export async function moveGroupToCart(token: string, user: UserContext) {
  return commerceTransaction(async (tx) => {
    const group = await findGroup(tx, token);
    if (group.ownerId !== user.id) throw new CommerceError(403, "NOT_GROUP_OWNER", "Only the host can move this cart to checkout.");
    if (group.closed) throw new CommerceError(409, "GROUP_CLOSED", "This shared cart was already moved.");
    const entries = entriesOf(group);
    const { owner, dishes } = await validateEntries(tx, group, entries);
    const rows = await cartRows(tx, user.id);
    if (JSON.stringify(baseline(rows)) !== JSON.stringify(groupBaseline.parse(group.baselineSnapshot))) {
      throw new CommerceError(409, "CART_CHANGED", "Your active cart changed since sharing. Keep it or clear it and create a new link.");
    }
    const updated = await tx.groupCart.updateMany({
      where: { id: group.id, version: group.version, closed: false, expiresAt: { gt: new Date() } },
      data: { closed: true, version: { increment: 1 } },
    });
    if (updated.count !== 1) throw new CommerceError(409, "GROUP_CHANGED", "The shared cart changed. Please try again.");
    await tx.cartItem.deleteMany({ where: { userId: user.id } });
    for (const item of aggregate(entries)) {
      await tx.cartItem.create({ data: { userId: user.id, restaurantId: group.restaurantId, ...item } });
    }
    const next = await cartRows(tx, user.id);
    validateCart(next, owner); enforceBudget(cartView(next).subtotal, owner);
    if (next.length !== dishes.length) throw new CommerceError(409, "INVALID_CART", "Shared cart changed.");
    return cartView(next);
  });
}
