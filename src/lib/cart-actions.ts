import "server-only";
import type { UserContext } from "./auth";
import { cartRows, cartView, commerceTransaction, currentUser, validateCart } from "./commerce";
import { CommerceError } from "./errors";
import { enforceBudget, enforceDish, enforceOpen, enforceSingleRestaurant } from "./guardrails";

export type ComboItem = { dishId: string; quantity: number };

export async function addComboToCart(user: UserContext, items: ComboItem[], maxTotal?: number) {
  if (!items.length || items.length > 12 || items.some((i) => !Number.isInteger(i.quantity) || i.quantity < 1 || i.quantity > 99)) {
    throw new CommerceError(400, "INVALID_COMBO", "Choose valid combo items.");
  }
  return commerceTransaction(async (tx) => {
    const fresh = await currentUser(tx, user.id);
    const rows = await cartRows(tx, user.id);
    validateCart(rows, fresh);
    const quantities = new Map<string, number>();
    for (const item of items) quantities.set(item.dishId, (quantities.get(item.dishId) ?? 0) + item.quantity);
    const dishes = await tx.dish.findMany({ where: { id: { in: [...quantities.keys()] } }, include: { restaurant: true } });
    if (dishes.length !== quantities.size) throw new CommerceError(404, "DISH_NOT_FOUND", "A combo dish is no longer available.");
    let restaurantId = rows[0]?.restaurantId;
    let total = cartView(rows).subtotal;
    for (const dish of dishes) {
      enforceOpen(dish.restaurant);
      enforceDish(fresh, dish);
      enforceSingleRestaurant(restaurantId, dish.restaurantId);
      restaurantId = dish.restaurantId;
      const quantity = quantities.get(dish.id)!;
      if (quantity + (rows.find((r) => r.dishId === dish.id)?.quantity ?? 0) > 99) {
        throw new CommerceError(409, "QUANTITY_LIMIT", "A dish cannot exceed 99 units.");
      }
      total += dish.price * quantity;
    }
    enforceBudget(total, fresh);
    if (maxTotal !== undefined && total > maxTotal) throw new CommerceError(409, "COMBO_BUDGET_EXCEEDED", "The cart exceeds the planned combo budget. Clear items or make a new plan.");
    for (const dish of dishes) {
      const quantity = quantities.get(dish.id)!;
      await tx.cartItem.upsert({
        where: { userId_dishId: { userId: user.id, dishId: dish.id } },
        create: { userId: user.id, dishId: dish.id, restaurantId: dish.restaurantId, quantity },
        update: { quantity: { increment: quantity } },
      });
    }
    const next = await cartRows(tx, user.id);
    validateCart(next, fresh);
    return cartView(next);
  });
}

export async function swapCartDish(user: UserContext, fromId: string, toId: string) {
  return commerceTransaction(async (tx) => {
    const fresh = await currentUser(tx, user.id);
    const rows = await cartRows(tx, user.id);
    const from = rows.find((row) => row.dishId === fromId);
    const to = await tx.dish.findUnique({ where: { id: toId }, include: { restaurant: true } });
    if (!from || !to || fromId === toId) throw new CommerceError(409, "SWAP_UNAVAILABLE", "This swap is no longer available.");
    if (from.restaurantId !== to.restaurantId || to.price >= from.dish.price || to.vegType !== from.dish.vegType) {
      throw new CommerceError(409, "SWAP_UNAVAILABLE", "Choose a lower-priced dish of the same type from this restaurant.");
    }
    enforceOpen(to.restaurant);
    enforceDish(fresh, to);
    const existing = rows.find((row) => row.dishId === toId);
    if ((existing?.quantity ?? 0) + from.quantity > 99) throw new CommerceError(409, "QUANTITY_LIMIT", "A dish cannot exceed 99 units.");
    enforceBudget(cartView(rows).subtotal - from.dish.price * from.quantity + to.price * from.quantity, fresh);
    await tx.cartItem.delete({ where: { id: from.id } });
    await tx.cartItem.upsert({
      where: { userId_dishId: { userId: user.id, dishId: toId } },
      create: { userId: user.id, dishId: toId, restaurantId: to.restaurantId, quantity: from.quantity },
      update: { quantity: { increment: from.quantity } },
    });
    const next = await cartRows(tx, user.id);
    validateCart(next, fresh);
    return cartView(next);
  });
}
