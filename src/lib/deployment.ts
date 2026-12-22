import "server-only";
import { isLegacyDemoAccount } from "./demo-account";

// The public demo is available unless explicitly disabled. The old demo
// address remains opt-in so existing databases do not expose it by default.
export function demoAccountEnabled() {
  return process.env.ENABLE_DEMO_ACCOUNT !== "false";
}

export function demoAccountAllowed(email: string) {
  return demoAccountEnabled() && (!isLegacyDemoAccount(email) || process.env.ENABLE_DEMO_ACCOUNT === "true");
}

export function evaluationEnabled() {
  const flag = process.env.ENABLE_EVAL_API;
  return flag === "true" || (flag !== "false" && process.env.NODE_ENV !== "production");
}
