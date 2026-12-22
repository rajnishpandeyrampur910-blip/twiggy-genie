import { refundPolicy } from "@/lib/refund-policy";

export function RefundPolicy() {
  return <section className="refund-policy">
    <h3>Cancellation &amp; Refund Policy</h3>
    <ul>{refundPolicy.map((line) => <li key={line}>{line}</li>)}</ul>
  </section>;
}
