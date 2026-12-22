// JWT_SECRET remains supported for existing deployments.
export function sessionSecret() {
  return process.env.AUTH_SECRET || process.env.JWT_SECRET;
}
