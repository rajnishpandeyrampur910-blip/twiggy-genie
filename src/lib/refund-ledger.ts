import "server-only";
import type { Prisma, Order } from "@prisma/client";
import { z } from "zod";
import { itemSchema } from "./commerce-schemas";
import { CommerceError } from "./errors";
import { issueReasons } from "./profile-types";

export const issueInput = z.strictObject({ reason: z.enum(issueReasons), dishId: z.string().min(1).max(128).optional() });
export async function creditRefund(tx: Prisma.TransactionClient, order: Order, input: {
  amountPaise: number; feePaise: number; reason: string; dishSummary: string; scopeKey?: string;
}) {
  const scopeKey = input.scopeKey ?? "ORDER";
  const existing = await tx.orderRefund.findFirst({ where: {
    orderId: order.id, ...(scopeKey === "ORDER" ? {} : { scopeKey: { in: ["ORDER", scopeKey] } }),
  } });
  if (existing) throw new CommerceError(409, "ALREADY_REFUNDED", "A refund has already been recorded for this order.");
  return tx.orderRefund.create({ data: { orderId: order.id, userId: order.userId, ...input, scopeKey } });
}
export function refundView(refund: { id: string; orderId: string; amountPaise: number; feePaise: number;
  reason: string; dishSummary: string; destination: string; createdAt: Date }) {
  const { id, orderId, amountPaise, feePaise, reason, dishSummary, destination, createdAt } = refund;
  return { id, orderId, amountPaise, feePaise, reason, dishSummary, destination, createdAt: createdAt.toISOString() };
}
export function summaryFor(order: Order, dishId?: string) {
  const items = z.array(itemSchema).parse(order.itemsSnapshot);
  const selected = dishId ? items.filter((i) => i.dishId === dishId) : items;
  if (!selected.length) throw new CommerceError(404, "ITEM_NOT_FOUND", "This dish is not in the order.");
  return { dishSummary: selected.map((i) => `${i.quantity} × ${i.name}`).join(", "),
    amountPaise: selected.reduce((sum, i) => sum + i.subtotal * 100, 0) };
}
