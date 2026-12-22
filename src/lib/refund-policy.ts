import type { OrderStatus } from "@prisma/client";

export const refundPolicy = [
  "Placed or within 60 seconds of placing, before dispatch — 100% refund, no fee.",
  "Accepted or Preparing after 60 seconds — 50% refund; 50% preparation fee.",
  "On the way — self-cancellation is unavailable. Contact Help & Support for missing or damaged items.",
  "Delivered — report a wrong item, missing dish or quality/spill issue for a 100% item or order refund.",
] as const;

export function cancellationPolicy(order: { status: OrderStatus; createdAt: Date; totalAmount: number }, now = new Date()) {
  if (order.status === "CANCELLED") return { allowed: false, refundPaise: 0, feePaise: 0, note: "Order already cancelled." };
  if (order.status === "OUT_FOR_DELIVERY" || order.status === "DELIVERED") return {
    allowed: false, refundPaise: 0, feePaise: 0,
    note: order.status === "OUT_FOR_DELIVERY"
      ? "Order is out for delivery — use Help & Support for missing or damaged items."
      : "Report an issue with this delivered order to request a refund.",
  };
  const full = order.status === "PLACED" || now.getTime() - order.createdAt.getTime() <= 60000;
  const total = order.totalAmount * 100;
  const refundPaise = full ? total : total / 2;
  return { allowed: true, refundPaise, feePaise: total - refundPaise,
    note: full ? "100% refund with no cancellation fee." : "50% refund after the restaurant preparation fee." };
}
export const rupees = (paise: number) => "₹" + (paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 });
