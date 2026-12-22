import "server-only";
import { randomUUID } from "node:crypto";
import { Prisma, type Order, type Restaurant } from "@prisma/client";
import { z } from "zod";
import type { UserContext } from "./auth";
import { prisma } from "./prisma";
import { CommerceError } from "./errors";
import { canonicalCity, deliveryEtaMinutes, distanceKm } from "./geo";
import { allowsDish, enforceBudget, enforceDish, enforceOpen, enforceSingleRestaurant, parseAllergens, sanitizeCatalogName, sanitizeDescription } from "./guardrails";
import { itemSchema, type CartSnapshotItem, type SearchInput } from "./commerce-schemas";
import { cancellationPolicy, rupees } from "./refund-policy";
import { creditRefund, refundView, summaryFor, type issueInput } from "./refund-ledger";

type Tx = Prisma.TransactionClient;
const cartInclude = { dish: true, restaurant: true } as const;
type CartRow = Prisma.CartItemGetPayload<{ include: typeof cartInclude }>;

export async function commerceTransaction<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await prisma.$transaction(fn, { maxWait: 10000, timeout: 15000, isolationLevel: "Serializable" });
    } catch (error) {
      if (attempt < 3 && error instanceof Prisma.PrismaClientKnownRequestError &&
        ["P2034", "P1008", "P2028"].includes(error.code)) {
        await new Promise((resolve) => setTimeout(resolve, 30 * (attempt + 1) + Math.random() * 30));
        continue;
      }
      throw error;
    }
  }
}

function restaurantView(restaurant: Restaurant, user: UserContext) {
  return {
    id: restaurant.id, name: sanitizeCatalogName(restaurant.name, "Restaurant " + restaurant.id), city: restaurant.city,
    cuisine: sanitizeCatalogName(restaurant.cuisine, "Cuisine"),
    description: sanitizeDescription(restaurant.description), lat: restaurant.lat, lng: restaurant.lng,
    rating: restaurant.rating, openHours: restaurant.openHours, isOpen: restaurant.isOpen,
    priceBand: restaurant.priceBand, distanceKm: Math.round(distanceKm(user, restaurant) * 100) / 100,
  };
}

function itemView(row: CartRow): CartSnapshotItem {
  return {
    dishId: row.dishId, name: sanitizeCatalogName(row.dish.name, "Dish " + row.dishId), quantity: row.quantity, unitPrice: row.dish.price,
    subtotal: row.quantity * row.dish.price, prepMinutes: row.dish.prepMinutes,
  };
}

export async function currentUser(tx: Tx, id: string): Promise<UserContext> {
  const user = await tx.user.findUnique({ where: { id } });
  if (!user) throw new CommerceError(401, "UNAUTHORIZED", "User no longer exists.");
  return user;
}

export async function cartRows(tx: Tx, userId: string): Promise<CartRow[]> {
  return tx.cartItem.findMany({ where: { userId }, include: cartInclude, orderBy: { dishId: "asc" } });
}

export function validateCart(rows: CartRow[], user: UserContext) {
  const restaurantId = rows[0]?.restaurantId;
  for (const row of rows) {
    enforceSingleRestaurant(restaurantId, row.restaurantId);
    if (row.dish.restaurantId !== row.restaurantId) {
      throw new CommerceError(409, "INVALID_CART", "The cart contains an invalid dish.");
    }
    enforceOpen(row.restaurant);
    enforceDish(user, row.dish);
  }
}

export function cartView(rows: CartRow[]) {
  const items = rows.map(itemView);
  return { restaurantId: rows[0]?.restaurantId ?? null, items, subtotal: items.reduce((n, item) => n + item.subtotal, 0) };
}

export async function searchRestaurants(user: UserContext, input: SearchInput) {
  const city = canonicalCity(input.city ?? user.city);
  // PostgreSQL's default contains comparison is case-sensitive. Match the
  // existing SQLite search behavior on the PostgreSQL provider.
  const contains = (value: string) => ({
    contains: value,
    ...(/^postgres(?:ql)?:\/\//i.test(process.env.DATABASE_URL ?? "") ? { mode: "insensitive" as const } : {}),
  });
  const restaurants = await prisma.restaurant.findMany({
    where: {
      city,
      ...(input.cuisine ? { cuisine: contains(input.cuisine) } : {}),
      ...(input.query ? { OR: [{ name: contains(input.query) }, { cuisine: contains(input.query) }] } : {}),
    },
  });
  return {
    restaurants: restaurants.map((r) => restaurantView(r, user))
      .sort((a, b) => a.distanceKm - b.distanceKm || b.rating - a.rating || a.id.localeCompare(b.id))
      .slice(0, input.limit ?? 20),
  };
}

export async function getMenu(user: UserContext, restaurantId: string) {
  const restaurant = await prisma.restaurant.findUnique({
    where: { id: restaurantId }, include: { dishes: { orderBy: { id: "asc" } } },
  });
  if (!restaurant) throw new CommerceError(404, "RESTAURANT_NOT_FOUND", "Restaurant not found.");
  return {
    restaurant: restaurantView(restaurant, user),
    dishes: restaurant.dishes.filter((d) => allowsDish(user, d)).map((d) => ({
      id: d.id, restaurantId: d.restaurantId, name: sanitizeCatalogName(d.name, "Dish " + d.id),
      vegType: d.vegType, jainFriendly: d.jainFriendly, spiceLevel: d.spiceLevel,
      allergens: parseAllergens(d.allergens), price: d.price, prepMinutes: d.prepMinutes, rating: d.rating,
    })),
  };
}

export async function addToCart(user: UserContext, dishId: string, quantity: number) {
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
    throw new CommerceError(400, "INVALID_QUANTITY", "Quantity must be between 1 and 99.");
  }
  return commerceTransaction(async (tx) => {
    const freshUser = await currentUser(tx, user.id);
    const dish = await tx.dish.findUnique({ where: { id: dishId }, include: { restaurant: true } });
    if (!dish) throw new CommerceError(404, "DISH_NOT_FOUND", "Dish not found.");
    enforceOpen(dish.restaurant);
    enforceDish(freshUser, dish);
    enforceDish(user, dish);
    const rows = await cartRows(tx, user.id);
    validateCart(rows, freshUser);
    validateCart(rows, user);
    for (const row of rows) enforceSingleRestaurant(row.restaurantId, dish.restaurantId);
    const existing = rows.find((row) => row.dishId === dishId);
    enforceBudget(cartView(rows).subtotal + dish.price * quantity, freshUser);
    enforceBudget(cartView(rows).subtotal + dish.price * quantity, user);
    if ((existing?.quantity ?? 0) + quantity > 99) {
      throw new CommerceError(409, "QUANTITY_LIMIT", "A dish cannot exceed 99 units.");
    }
    await tx.cartItem.upsert({
      where: { userId_dishId: { userId: user.id, dishId } },
      create: { userId: user.id, dishId, restaurantId: dish.restaurantId, quantity },
      update: { quantity: { increment: quantity } },
    });
    return cartView(await cartRows(tx, user.id));
  });
}

export async function setCartQuantity(user: UserContext, dishId: string, quantity: number) {
  if (!Number.isInteger(quantity) || quantity < 0 || quantity > 99) {
    throw new CommerceError(400, "INVALID_QUANTITY", "Quantity must be between 0 and 99.");
  }
  return commerceTransaction(async (tx) => {
    const rows = await cartRows(tx, user.id);
    const row = rows.find((item) => item.dishId === dishId);
    if (!row) throw new CommerceError(404, "CART_ITEM_NOT_FOUND", "Cart item not found.");
    if (quantity === 0) {
      await tx.cartItem.delete({ where: { id: row.id } });
    } else {
      const freshUser = await currentUser(tx, user.id);
      validateCart(rows, freshUser);
      if (quantity > row.quantity) enforceBudget(cartView(rows).subtotal + (quantity - row.quantity) * row.dish.price, freshUser);
      await tx.cartItem.update({ where: { id: row.id }, data: { quantity } });
    }
    return cartView(await cartRows(tx, user.id));
  });
}

export async function viewCart(user: UserContext) {
  return cartView(await cartRows(prisma, user.id));
}

export async function clearCart(user: UserContext) {
  return commerceTransaction(async (tx) => {
    await tx.cartItem.deleteMany({ where: { userId: user.id } });
    return cartView([]);
  });
}

export async function previewOrder(user: UserContext) {
  return commerceTransaction(async (tx) => {
    const freshUser = await currentUser(tx, user.id);
    const rows = await cartRows(tx, user.id);
    if (!rows.length) throw new CommerceError(409, "EMPTY_CART", "Add dishes before previewing an order.");
    validateCart(rows, freshUser);
    validateCart(rows, user);
    const cart = cartView(rows);
    enforceBudget(cart.subtotal, freshUser);
    enforceBudget(cart.subtotal, user);
    const restaurant = rows[0].restaurant;
    const eta = deliveryEtaMinutes(Math.max(...rows.map((r) => r.dish.prepMinutes)), freshUser, restaurant);
    const confirmationId = randomUUID();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
    await tx.orderPreview.create({
      data: {
        confirmationId, userId: user.id, restaurantId: restaurant.id, itemsSnapshot: cart.items,
        totalAmount: cart.subtotal, deliveryEtaMinutes: eta, expiresAt,
      },
    });
    return {
      confirmationId, restaurantId: restaurant.id, items: cart.items, totalAmount: cart.subtotal,
      deliveryEtaMinutes: eta, expiresAt: expiresAt.toISOString(), requiresExtraConfirmation: cart.subtotal > 2000,
    };
  });
}

function orderView(order: Order) {
  return {
    orderId: order.id, restaurantId: order.restaurantId, items: z.array(itemSchema).parse(order.itemsSnapshot),
    totalAmount: order.totalAmount, deliveryEtaMinutes: order.deliveryEtaMinutes, status: order.status,
    statusUpdatedAt: order.statusUpdatedAt.toISOString(), createdAt: order.createdAt.toISOString(),
  };
}

export async function placeOrder(user: UserContext, confirmationId: string, confirmHighValue = false) {
  return commerceTransaction(async (tx) => {
    const now = new Date();
    const preview = await tx.orderPreview.findUnique({ where: { confirmationId } });
    if (!preview || preview.userId !== user.id) throw new CommerceError(404, "PREVIEW_NOT_FOUND", "Order preview not found.");
    if (preview.used || preview.expiresAt <= now) throw new CommerceError(409, "PREVIEW_INVALID", "Preview expired or already used. Create a new preview.");
    if (preview.totalAmount > 2000 && !confirmHighValue) {
      throw new CommerceError(409, "EXTRA_CONFIRMATION_REQUIRED", "Explicitly confirm the order above ₹2000.");
    }
    const claimed = await tx.orderPreview.updateMany({
      where: { confirmationId, userId: user.id, used: false, expiresAt: { gt: now } }, data: { used: true },
    });
    if (claimed.count !== 1) throw new CommerceError(409, "PREVIEW_INVALID", "Preview expired or already used.");
    const freshUser = await currentUser(tx, user.id);
    enforceBudget(preview.totalAmount, freshUser);
    enforceBudget(preview.totalAmount, user);
    const rows = await cartRows(tx, user.id);
    validateCart(rows, freshUser);
    validateCart(rows, user);
    const cart = cartView(rows);
    const snapshot = z.array(itemSchema).parse(preview.itemsSnapshot);
    if (!rows.length || cart.restaurantId !== preview.restaurantId || cart.subtotal !== preview.totalAmount ||
      JSON.stringify(cart.items) !== JSON.stringify(snapshot)) {
      throw new CommerceError(409, "CART_CHANGED", "Your cart changed. Create a new preview.");
    }
    const order = await tx.order.create({
      data: {
        userId: user.id, restaurantId: preview.restaurantId, itemsSnapshot: snapshot,
        totalAmount: preview.totalAmount, deliveryEtaMinutes: preview.deliveryEtaMinutes, status: "PLACED",
      },
    });
    await tx.cartItem.deleteMany({ where: { userId: user.id } });
    return orderView(order);
  });
}

const progression = [
  { seconds: 60, status: "ACCEPTED" }, { seconds: 75, status: "PREPARING" },
  { seconds: 105, status: "OUT_FOR_DELIVERY" }, { seconds: 135, status: "DELIVERED" },
] as const;

async function ownedOrder(tx: Tx, userId: string, orderId: string): Promise<Order> {
  const order = await tx.order.findFirst({ where: { id: orderId, userId } });
  if (!order) throw new CommerceError(404, "ORDER_NOT_FOUND", "Order not found.");
  return order;
}

async function advanceOrder(tx: Tx, order: Order): Promise<Order> {
  if (order.status === "CANCELLED" || order.status === "DELIVERED") return order;
  const elapsed = (Date.now() - order.createdAt.getTime()) / 1000;
  const stage = [...progression].reverse().find((s) => elapsed >= s.seconds);
  if (!stage || progression.findIndex((s) => s.status === order.status) >= progression.indexOf(stage)) return order;
  const updatedAt = new Date(order.createdAt.getTime() + stage.seconds * 1000);
  await tx.order.updateMany({
    where: { id: order.id, status: order.status }, data: { status: stage.status, statusUpdatedAt: updatedAt },
  });
  return tx.order.findUniqueOrThrow({ where: { id: order.id } });
}

export async function trackOrder(user: UserContext, orderId: string) {
  return commerceTransaction(async (tx) => orderView(await advanceOrder(tx, await ownedOrder(tx, user.id, orderId))));
}

export async function listOrders(user: UserContext) {
  return commerceTransaction(async (tx) => {
    const orders = await tx.order.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 20 });
    const views = [];
    for (const order of orders) views.push(orderView(await advanceOrder(tx, order)));
    return { orders: views };
  });
}

export async function cancellationQuote(user: UserContext, orderId: string) {
  return commerceTransaction(async (tx) => {
    const order = await advanceOrder(tx, await ownedOrder(tx, user.id, orderId));
    return { orderId, status: order.status, ...cancellationPolicy(order) };
  });
}

export async function cancelOrder(user: UserContext, orderId: string, confirmedRefundPaise?: number) {
  return commerceTransaction(async (tx) => {
    const order = await advanceOrder(tx, await ownedOrder(tx, user.id, orderId));
    if (order.status === "CANCELLED") return orderView(order);
    const policy = cancellationPolicy(order);
    if (!policy.allowed) throw new CommerceError(409, "CANNOT_CANCEL", policy.note);
    if (policy.feePaise > 0 && confirmedRefundPaise !== policy.refundPaise) {
      throw new CommerceError(409, "REFUND_CONFIRMATION_REQUIRED",
        `Confirm the ${rupees(policy.feePaise)} preparation fee and ${rupees(policy.refundPaise)} refund before cancelling.`);
    }
    const cancelled = await tx.order.update({
      where: { id: order.id }, data: { status: "CANCELLED", statusUpdatedAt: new Date() },
    });
    await creditRefund(tx, order, { amountPaise: policy.refundPaise, feePaise: policy.feePaise,
      reason: "Cancellation", dishSummary: summaryFor(order).dishSummary });
    return orderView(cancelled);
  });
}

export async function reportOrderIssue(user: UserContext, orderId: string, input: z.infer<typeof issueInput>) {
  return commerceTransaction(async (tx) => {
    const order = await advanceOrder(tx, await ownedOrder(tx, user.id, orderId));
    if (order.status !== "DELIVERED") throw new CommerceError(409, "NOT_DELIVERED", "Report an issue after delivery.");
    const summary = summaryFor(order, input.dishId);
    return refundView(await creditRefund(tx, order, { ...summary, feePaise: 0, reason: input.reason,
      scopeKey: input.dishId ?? "ORDER" }));
  });
}
