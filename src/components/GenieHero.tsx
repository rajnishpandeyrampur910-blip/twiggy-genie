import { Icon } from "./Icon";

export function GenieHero() {
  return <section className="genie-hero">
    <div className="hero-copy">
      <div className="hero-eyebrow"><span className="live-dot" /> AI FOOD CONCIERGE</div>
      <h1>Meet your food genie.</h1>
      <p>Discover meals, build your cart, and order with confidence.</p>
      <div className="hero-tags">
        <span><Icon name="sparkle" /> Gemini 2.5 Flash</span>
        <span><Icon name="shield" /> Safety guardrails</span>
      </div>
    </div>
    <svg className="hero-art" viewBox="92 2 270 196" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id="heroPlateGlow">
          <stop stopColor="#8fdbaf" stopOpacity=".26" />
          <stop offset="1" stopColor="#8fdbaf" stopOpacity="0" />
        </radialGradient>
        <pattern id="heroDots" width="13" height="13" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1" fill="#bdd6ae" opacity=".3" />
        </pattern>
        <clipPath id="plateClip"><circle cx="220" cy="104" r="65" /></clipPath>
      </defs>
      <path d="M0 0h380v200H0z" fill="url(#heroDots)" opacity=".65" />
      <circle cx="220" cy="104" r="100" fill="url(#heroPlateGlow)" />
      <circle cx="220" cy="104" r="99" stroke="#c5e6d1" strokeOpacity=".4" />
      <circle cx="220" cy="104" r="88" stroke="#a9c39f" strokeOpacity=".3" strokeDasharray="3 5" />
      <circle cx="220" cy="104" r="77" fill="#e9dcb5" />
      <circle cx="220" cy="104" r="71" fill="#f9eccb" stroke="#c1af82" strokeWidth="2" />
      <circle cx="220" cy="104" r="65" fill="#e7d29a" />
      <g clipPath="url(#plateClip)">
        <path d="M155 50c40-17 78 5 78 48 0 41-33 71-77 68Z" fill="#e6a948" />
        {Array.from({ length: 32 }, (_, i) => {
          const x = 161 + ((i * 23) % 64), y = 48 + ((i * 31) % 112);
          return <ellipse key={i} cx={x} cy={y} rx="3.5" ry="1.3" fill={i % 3 ? "#f4d586" : "#c87f31"}
            transform={`rotate(${i * 37} ${x} ${y})`} />;
        })}
        <path d="M232 43c31 3 54 25 57 54-20 8-43 3-61-14-8-14-6-27 4-40Z" fill="#477b4c" />
        {[0, 1, 2, 3].map((i) => <path key={i} d={`M${230 + i * 9} ${46 + i * 4}c-4 16 8 35 24 42`}
          stroke="#a6c879" strokeWidth="4" strokeLinecap="round" />)}
        <circle cx="249" cy="119" r="17" fill="#b54d35" /><circle cx="249" cy="119" r="12" fill="#e4774e" />
        <path d="m241 112 16 14m-16 0 16-14" stroke="#f6a96a" strokeWidth="2" />
        <circle cx="224" cy="145" r="14" fill="#b54d35" /><circle cx="224" cy="145" r="9" fill="#e4774e" />
        <path d="M259 140c-10-14-15-13-18-23m11 21c2-9 9-14 14-15m-20 7c-7-3-14-2-18-7"
          stroke="#537347" strokeWidth="3" strokeLinecap="round" />
        <path d="m205 77 5-6m-16 21 5-4m-23 31 5-7m24 30 5-5" stroke="#658344" strokeWidth="3" strokeLinecap="round" />
      </g>
      <g stroke="#eacb7d" strokeWidth="2" strokeLinecap="round">
        <path d="M108 55v20m-10-10h20m205 66v16m-8-8h16M123 144v12m-6-6h12" />
      </g>
      <g stroke="#a9c39f" strokeWidth="3" strokeLinecap="round" opacity=".8">
        <path d="m319 48 15 30m-9-33 15 30m-20-18 14-7m-2 25 16 35" />
      </g>
    </svg>
  </section>;
}
