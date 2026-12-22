import "server-only";
import type { UserContext } from "./auth";
import { parseAllergens } from "./guardrails";

export function withCatalogSearch(response: Response, user: UserContext, query: string) {
  if (!query) return response;
  response.headers.set("X-Genie-Search-Query", query);
  const scope = { diet: user.diet, allergens: parseAllergens(user.allergens), defaultBudget: user.defaultBudget };
  response.headers.set("X-Genie-Search-Scope", Buffer.from(JSON.stringify(scope)).toString("base64url"));
  return response;
}
