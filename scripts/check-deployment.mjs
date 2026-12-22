// Vercel functions need a hosted database and a stable signing key.
if (process.env.VERCEL === "1") {
  const errors = [];
  const database = process.env.DATABASE_URL ?? "";
  const postgres = /^postgres(?:ql)?:\/\/[^\s]+$/i.test(database);
  const turso = /^libsql:\/\/[^\s]+$/i.test(database);
  const secret = process.env.AUTH_SECRET || process.env.JWT_SECRET || "";

  if (!postgres && !turso) errors.push("Set DATABASE_URL to a hosted PostgreSQL or libsql:// URL.");
  if (turso && !process.env.TURSO_AUTH_TOKEN?.trim()) errors.push("Set TURSO_AUTH_TOKEN for Turso.");
  if (process.env.DIRECT_URL && !/^postgres(?:ql)?:\/\/[^\s]+$/i.test(process.env.DIRECT_URL)) {
    errors.push("DIRECT_URL must be a PostgreSQL URL.");
  }
  if (secret.length < 32 || secret === "twiggy-genie-secret-2026") {
    errors.push("Set AUTH_SECRET (or JWT_SECRET) to a unique random value of at least 32 characters.");
  }
  if (process.env.AUTH_DEMO_OTP === "true") errors.push("Disable AUTH_DEMO_OTP on Vercel.");
  if (errors.length) {
    console.error("Deployment configuration is incomplete:\n" + errors.map((error) => "- " + error).join("\n"));
    process.exitCode = 1;
  }
}
