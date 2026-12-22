import { z } from "zod";
import { dietSchema } from "./commerce-schemas";
import { CommerceError } from "./errors";

export const catalogSearchScopeSchema = z.strictObject({
  diet: dietSchema, allergens: z.array(z.string().min(1).max(80)).max(100), defaultBudget: z.number().int().nonnegative(),
});

export function parseCatalogSearchScope(header: string | null) {
  if (!header) return null;
  try {
    if (header.length > 12000 || !/^[A-Za-z0-9_-]+$/.test(header)) throw new Error();
    return catalogSearchScopeSchema.parse(JSON.parse(Buffer.from(header, "base64url").toString("utf8")));
  } catch {
    throw new CommerceError(400, "INVALID_INPUT", "Invalid catalog search filters.");
  }
}

export type CatalogSearchScope = z.infer<typeof catalogSearchScopeSchema>;
