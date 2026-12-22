import type { OrderView } from "@/lib/ui-types";
import { Icon } from "./Icon";

const steps = ["Placed", "Accepted", "Preparing", "On the way", "Delivered"];

function stepIndex(status: OrderView["status"]) {
  switch (status) {
    case "PLACED": return 0;
    case "ACCEPTED": return 1;
    case "PREPARING": return 2;
    case "OUT_FOR_DELIVERY": return 3;
    case "DELIVERED": return 4;
    case "CANCELLED": return -1;
  }
}

export function OrderProgress({ order }: { order: OrderView }) {
  const current = stepIndex(order.status);
  if (current < 0) return <p className="order-cancelled">Order cancelled</p>;

  const estimate = new Date(Date.parse(order.createdAt) + order.deliveryEtaMinutes * 60_000);
  const validEstimate = !Number.isNaN(estimate.getTime());
  return <div className="order-progress">
    <ol className="order-steps" aria-label="Order progress">
      {steps.map((label, index) => {
        const state = index < current || current === steps.length - 1 ? "complete" : index === current ? "current" : "upcoming";
        return <li key={label} className={`order-step ${state}`} aria-current={index === current ? "step" : undefined}>
          <span className="order-step-dot" aria-hidden="true">{state === "complete" ? <Icon name="check" /> : null}</span>
          <span className="order-step-label">{label}<span className="sr-only"> · {state === "complete" ? "Complete" : state === "current" ? "Current step" : "Upcoming"}</span></span>
        </li>;
      })}
    </ol>
    {order.status !== "DELIVERED" && validEstimate && <div className="order-eta">
      <Icon name="clock" /><span>Est. delivery by <time dateTime={estimate.toISOString()}>
        {new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" }).format(estimate)}
      </time></span>
    </div>}
  </div>;
}
