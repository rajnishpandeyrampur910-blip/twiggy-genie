import type { SVGProps } from "react";

const paths = {
  sparkle: <><path d="m12 2 1.8 6.2L20 10l-6.2 1.8L12 18l-1.8-6.2L4 10l6.2-1.8L12 2Z" /><path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z" /></>,
  sliders: <><path d="M4 7h10m4 0h2M4 17h2m4 0h10" /><circle cx="16" cy="7" r="2" /><circle cx="8" cy="17" r="2" /></>,
  plug: <><path d="m8 3 2 4m6-4 2 4M7 8h12l-2 6a5 5 0 0 1-10-1L7 8Zm5 8v5" /></>,
  pin: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
  leaf: <><path d="M20 4c-9 0-16 3-16 10a6 6 0 0 0 6 6c7 0 10-7 10-16Z" /><path d="M3 21c3-6 8-10 13-13" /></>,
  wallet: <><rect x="3" y="6" width="18" height="14" rx="3" /><path d="M4 8V6a2 2 0 0 1 2-2h12m-1 9h4m-4 0h-1" /></>,
  shield: <><path d="m12 22 8-4V5l-8-3-8 3v13l8 4Z" /><path d="m8.5 12 2.5 2.5 4.5-5" /></>,
  chat: <path d="M21 11a8 8 0 0 1-8 8H8l-5 3 1.5-5A8 8 0 0 1 3 11a9 9 0 1 1 18 0Z" />,
  book: <><path d="M12 6c-3-2-6-2-9-1v13c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1Zm0 0v13" /></>,
  bag: <><path d="M5 8h14l2 13H3L5 8Z" /><path d="M9 9V6a3 3 0 0 1 6 0v3" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  search: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 5 5" /></>,
  send: <><path d="m3 4 18 8-18 8 4-8-4-8Zm4 8h14" /></>,
  star: <path d="m12 2 3 6 6.5 1-4.8 4.6 1.2 6.5-5.9-3.1-5.9 3.1 1.2-6.5L2.5 9 9 8l3-6Z" />,
  bowl: <><path d="M3 12h18c-1 5-4 8-9 8s-8-3-9-8Zm4 9h10M7 9c-2-3 2-3 1-6m4 6c-2-3 2-3 1-6m4 6c-2-3 2-3 1-6" /></>,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  chevron: <path d="m9 18 6-6-6-6" />,
  down: <path d="m6 9 6 6 6-6" />,
  copy: <><rect x="8" y="8" width="13" height="13" rx="2" /><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
  check: <path d="m4 12 5 5L20 6" />,
  receipt: <><path d="M5 3h14v18l-3-2-4 2-4-2-3 2V3Z" /><path d="M8 8h8m-8 4h8m-8 4h5" /></>,
  trash: <><path d="M4 7h16M9 7V4h6v3m3 0-1 14H7L6 7m4 3v8m4-8v8" /></>,
  trace: <><path d="M4 5h6v5H4zM14 14h6v5h-6zM7 10v6h7" /></>,
  logout: <><path d="M10 4H5v16h5m5-13 5 5-5 5m5-5H9" /></>,
  mic: <><rect x="9" y="3" width="6" height="12" rx="3" /><path d="M6 11a6 6 0 0 0 12 0M12 17v4m-4 0h8" /></>,
  speaker: <><path d="M4 9v6h4l5 4V5L8 9H4Zm12-1a6 6 0 0 1 0 8m2-11a10 10 0 0 1 0 14" /></>,
} satisfies Record<string, React.ReactNode>;

export type IconName = keyof typeof paths;
export function Icon({ name, ...props }: SVGProps<SVGSVGElement> & { name: IconName }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>{paths[name]}</svg>;
}
