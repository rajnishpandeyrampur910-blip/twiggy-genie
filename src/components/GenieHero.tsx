import type { ReactNode } from "react";
import { Icon } from "./Icon";

export function GenieHero({ children }: { children: ReactNode }) {
  return <section className="genie-hero">
    <div className="hero-copy">
      <div className="hero-eyebrow"><Icon name="sparkle" /> Twiggy Genie</div>
      <h1>Meet your food genie.</h1>
      <p>Find a meal, build your cart, and follow your order.</p>
    </div>
    {children}
  </section>;
}
