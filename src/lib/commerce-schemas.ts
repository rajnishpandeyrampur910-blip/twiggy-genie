import { z } from "zod";

export const dietSchema = z.enum(["veg", "jain", "eggetarian", "nonveg"]);
export const allergenSchema = z.array(z.string().trim().min(1).max(80)).max(50);
export const idSchema = z.string().min(1).max(128);
export const emptyInput = z.strictObject({});
export const searchInput = z.strictObject({
  query: z.string().trim().min(1).max(100).optional(),
  city: z.string().trim().min(1).max(100).optional(),
  cuisine: z.string().trim().min(1).max(100).optional(),
  limit: z.number().int().min(1).max(100).optional(),
});
export const menuInput = z.strictObject({ restaurantId: idSchema });
export const addInput = z.strictObject({ dishId: idSchema, quantity: z.number().int().min(1).max(99) });
export const quantityInput = z.strictObject({ dishId: idSchema, quantity: z.number().int().min(0).max(99) });
export const placeInput = z.strictObject({
  confirmationId: idSchema,
  confirmHighValue: z.boolean().optional(),
});
export const orderInput = z.strictObject({ orderId: idSchema });
export const cancelInput = orderInput.extend({ confirmedRefundPaise: z.number().int().nonnegative().optional() });

export const restaurantSchema = z.strictObject({
  id: z.string(), name: z.string(), city: z.string(), cuisine: z.string(),
  description: z.string(), lat: z.number(), lng: z.number(), rating: z.number(),
  openHours: z.string(), isOpen: z.boolean(), priceBand: z.number().int(), distanceKm: z.number(),
});
export const dishSchema = z.strictObject({
  id: z.string(), restaurantId: z.string(), name: z.string(),
  vegType: z.enum(["veg", "egg", "nonveg"]), jainFriendly: z.boolean(),
  spiceLevel: z.number().int(), allergens: z.array(z.string()), price: z.number().int(),
  prepMinutes: z.number().int(), rating: z.number(),
});
export const itemSchema = z.strictObject({
  dishId: z.string(), name: z.string(), quantity: z.number().int().positive(),
  unitPrice: z.number().int().positive(), subtotal: z.number().int().positive(),
  prepMinutes: z.number().int().positive(),
});
export const searchOutput = z.strictObject({ restaurants: z.array(restaurantSchema) });
export const menuOutput = z.strictObject({ restaurant: restaurantSchema, dishes: z.array(dishSchema) });
export const cartOutput = z.strictObject({
  restaurantId: z.string().nullable(), items: z.array(itemSchema), subtotal: z.number().int(),
});
export const previewOutput = z.strictObject({
  confirmationId: z.string(), restaurantId: z.string(), items: z.array(itemSchema),
  totalAmount: z.number().int(), deliveryEtaMinutes: z.number().int(),
  expiresAt: z.string(), requiresExtraConfirmation: z.boolean(),
});
export const orderOutput = z.strictObject({
  orderId: z.string(), restaurantId: z.string(), items: z.array(itemSchema),
  totalAmount: z.number().int(), deliveryEtaMinutes: z.number().int(),
  status: z.enum(["PLACED", "ACCEPTED", "PREPARING", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"]),
  statusUpdatedAt: z.string(), createdAt: z.string(),
});

export type SearchInput = z.infer<typeof searchInput>;
export type CartSnapshotItem = z.infer<typeof itemSchema>;
