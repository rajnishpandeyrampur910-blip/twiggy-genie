export const DEMO_EMAIL = "demo@twiggygenie.app";
export const DEMO_PASSWORD = "Demo@1234";

export function isLegacyDemoAccount(email: string) {
  return email.trim().toLowerCase() === "demo@twiggy.in";
}

export function isDemoAccount(email: string) {
  return email.trim().toLowerCase() === DEMO_EMAIL || isLegacyDemoAccount(email);
}

export function accountInitials(name: string, email: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return Array.from(email)[0]?.toUpperCase() ?? "?";
  return (Array.from(words[0])[0] + (words.length > 1 ? Array.from(words.at(-1)!)[0] : "")).toUpperCase();
}
