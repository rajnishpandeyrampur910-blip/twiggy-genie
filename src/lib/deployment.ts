import "server-only";

// Local development keeps the demo and evaluation tools available by default.
// Production deployments must opt in explicitly.
export function demoAccountEnabled() {
  const flag = process.env.ENABLE_DEMO_ACCOUNT;
  return flag === "true" || (flag !== "false" && process.env.NODE_ENV !== "production");
}

export function evaluationEnabled() {
  const flag = process.env.ENABLE_EVAL_API;
  return flag === "true" || (flag !== "false" && process.env.NODE_ENV !== "production");
}
