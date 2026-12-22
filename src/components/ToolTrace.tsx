import type { ChatMessage } from "@/lib/ui-types";
import { Icon } from "./Icon";

type Trace = NonNullable<ChatMessage["traces"]>[number];
const labels: Record<string, string> = {
  search_restaurants: "search_catalog", get_menu: "get_menu", add_to_cart: "build_cart",
  recommend_dishes: "recommend_dishes", plan_group: "plan_group", find_usual: "find_usual",
};
const checked = new Set(["get_menu", "add_to_cart", "preview_order", "recommend_dishes", "plan_group", "find_usual"]);

export function ToolTrace({ traces }: { traces: Trace[] }) {
  const completed = traces.filter((t) => t.ok !== undefined).length;
  const guarded = traces.some((t) => t.ok && checked.has(t.name));
  return <details className="tool-trace-summary">
    <summary><Icon name={guarded ? "check" : "trace"} />
      {guarded ? "Guardrails checked · " : ""}{completed} {completed === 1 ? "tool" : "tools"} executed
      {completed < traces.length && " · Running"}</summary>
    <div className="trace-group">{traces.map((t) => <details className="trace-pill" key={t.id}>
      <summary><Icon name="down" /><code>{labels[t.name] ?? t.name}</code>
        <span className={t.ok === false ? "trace-failed" : ""}>{t.ok === undefined ? "Running" : t.ok ? "Done" : "Blocked"}</span>
      </summary>
      {labels[t.name] && labels[t.name] !== t.name && <p className="catalog-hint">Tool · {t.name}</p>}
      {t.ok && checked.has(t.name) && <p className="catalog-hint">check_guardrails · diet, allergens, availability and budget</p>}
      <pre>{JSON.stringify({ input: t.input, output: t.output }, null, 2)}</pre>
    </details>)}</div>
  </details>;
}
