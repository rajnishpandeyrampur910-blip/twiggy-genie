import type { OrderView } from "@/lib/ui-types";

const labels: Record<OrderView["status"], string> = {
  PLACED: "Placed", ACCEPTED: "Accepted", PREPARING: "Preparing",
  OUT_FOR_DELIVERY: "On the way", DELIVERED: "Delivered", CANCELLED: "Cancelled",
};

export function OrderStatusPill({ status }: { status: OrderView["status"] }) {
  return <span className="order-status-pill" data-status={status}>{labels[status]}</span>;
}
