import "server-only";
import { z } from "zod";
import { publicUser, type UserContext } from "./auth";
import { commerceTransaction, currentUser } from "./commerce";
import { CommerceError } from "./errors";
import { canonicalCity, cityCoordinates } from "./geo";
import { allowsDish, sanitizeCatalogName } from "./guardrails";
import { prisma } from "./prisma";
import { refundView } from "./refund-ledger";

const text = (max: number) => z.string().trim().min(1).max(max);
export const addressInput = z.strictObject({
  street: text(300), area: text(120), city: text(100), isDefault: z.boolean().optional(),
});
export const setupInput = z.strictObject({
  name: text(100), street: text(300), area: text(120), city: text(100),
});
export const wishlistInput = z.strictObject({ dishId: text(128) });
export type AddressInput = z.infer<typeof addressInput>;
function location(raw: string) {
  const city = canonicalCity(raw);
  if (!Object.hasOwn(cityCoordinates, city)) throw new CommerceError(400, "UNKNOWN_CITY", "Choose a supported delivery city.");
  return { city, ...cityCoordinates[city] };
}
function addressText(street: string, area: string, city: string) {
  return [street, area, city].filter(Boolean).join(", ");
}

export async function listAddresses(user: UserContext) {
  return commerceTransaction(async (tx) => {
    let addresses = await tx.savedAddress.findMany({ where: { userId: user.id }, orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }] });
    if (!addresses.length) {
      const current = await currentUser(tx, user.id);
      if (current.profileComplete) {
        await tx.savedAddress.create({ data: { userId: user.id, street: current.address, area: "", city: current.city, isDefault: true } });
        addresses = await tx.savedAddress.findMany({ where: { userId: user.id }, orderBy: { createdAt: "asc" } });
      }
    }
    return { addresses };
  });
}

async function saveAddressInTransaction(tx: Parameters<Parameters<typeof commerceTransaction>[0]>[0],
  userId: string, input: AddressInput, id?: string) {
  const loc = location(input.city);
  const existing = id ? await tx.savedAddress.findFirst({ where: { id, userId } }) : null;
  if (id && !existing) throw new CommerceError(404, "ADDRESS_NOT_FOUND", "Address not found.");
  const count = await tx.savedAddress.count({ where: { userId } });
  if (!id && count >= 10) throw new CommerceError(409, "ADDRESS_LIMIT", "You can save up to 10 addresses.");
  const isDefault = !count || input.isDefault === true || existing?.isDefault === true;
  if (isDefault) await tx.savedAddress.updateMany({ where: { userId }, data: { isDefault: false } });
  const data = { street: input.street, area: input.area, city: loc.city, isDefault };
  const address = id ? await tx.savedAddress.update({ where: { id }, data }) :
    await tx.savedAddress.create({ data: { ...data, userId } });
  if (isDefault) {
    await tx.user.update({ where: { id: userId }, data: { ...loc, address: addressText(data.street, data.area, data.city) } });
  }
  return address;
}
export async function saveAddress(user: UserContext, input: AddressInput, id?: string) {
  return commerceTransaction(async (tx) => ({ address: await saveAddressInTransaction(tx, user.id, input, id),
    user: publicUser(await currentUser(tx, user.id)) }));
}
export async function deleteAddress(user: UserContext, id: string) {
  return commerceTransaction(async (tx) => {
    const address = await tx.savedAddress.findFirst({ where: { id, userId: user.id } });
    if (!address) throw new CommerceError(404, "ADDRESS_NOT_FOUND", "Address not found.");
    if (address.isDefault) throw new CommerceError(409, "DEFAULT_ADDRESS", "Choose another default address before deleting this one.");
    await tx.savedAddress.delete({ where: { id } });
    return { ok: true };
  });
}
export async function completeProfile(user: UserContext, input: z.infer<typeof setupInput>) {
  return commerceTransaction(async (tx) => {
    const current = await currentUser(tx, user.id);
    if (current.profileComplete) throw new CommerceError(409, "PROFILE_COMPLETE", "Your profile is already complete.");
    await saveAddressInTransaction(tx, user.id, { ...input, isDefault: true });
    const updated = await tx.user.update({ where: { id: user.id }, data: { name: input.name, profileComplete: true } });
    return { user: publicUser(updated) };
  });
}
export async function listRefunds(user: UserContext) {
  const rows = await prisma.orderRefund.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } });
  return { balancePaise: rows.reduce((sum, row) => sum + (row.destination === "GENIE_CASH" ? row.amountPaise : 0), 0),
    refunds: rows.map(refundView) };
}
export async function listWishlist(user: UserContext) {
  const rows = await prisma.wishlistItem.findMany({ where: { userId: user.id },
    include: { dish: { include: { restaurant: true } } }, orderBy: { createdAt: "desc" } });
  return { items: rows.map(({ dish }) => ({
    dishId: dish.id, name: sanitizeCatalogName(dish.name, "Dish " + dish.id), price: dish.price,
    restaurantId: dish.restaurantId, restaurantName: sanitizeCatalogName(dish.restaurant.name, "Restaurant " + dish.restaurantId),
    compatible: allowsDish(user, dish) && dish.restaurant.isOpen,
  })) };
}
export async function saveWishlist(user: UserContext, dishId: string, remove = false) {
  if (remove) {
    await prisma.wishlistItem.deleteMany({ where: { userId: user.id, dishId } });
    return { ok: true };
  }
  const dish = await prisma.dish.findUnique({ where: { id: dishId } });
  if (!dish) throw new CommerceError(404, "DISH_NOT_FOUND", "Dish not found.");
  await prisma.wishlistItem.upsert({ where: { userId_dishId: { userId: user.id, dishId } },
    create: { userId: user.id, dishId }, update: {} });
  return { ok: true };
}
