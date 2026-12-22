import "server-only";
import type { UserContext } from "./auth";
import { parseAllergens } from "./guardrails";
import { constraintText } from "./constraint-text";

const aliases: Record<string, string[]> = {
  peanut: ["peanut", "peanuts", "groundnut", "groundnuts"],
  tree_nut: ["tree nut", "tree nuts"], dairy: ["dairy", "milk", "lactose"],
  egg: ["egg", "eggs"], gluten: ["gluten", "wheat"], soy: ["soy", "soya", "soybean"],
  shellfish: ["shellfish", "prawn", "prawns", "shrimp", "crab"],
};

/** A request can tighten the stored profile. It can never relax it. */
export function requestUser(user: UserContext, text: string): UserContext {
  const lower = constraintText(text);
  const excluded = new Set(parseAllergens(user.allergens));
  for (const [key, names] of Object.entries(aliases)) {
    for (const name of names) {
      const pattern = new RegExp("\\b" + name + "\\b", "gi");
      for (const match of lower.matchAll(pattern)) {
        const index = match.index!;
        const before = lower.slice(Math.max(0, index - 55), index);
        const after = lower.slice(index + name.length, index + name.length + 16);
        if (/(?:\bno|\bwithout|\bavoid|\bexclude|\ballergic to|\ballergy to|\bfree of)\s+(?:[\w ,]+\s+(?:and|or)\s+)?$/.test(before) ||
          /^[ -]*free\b|^\s+allerg(?:y|ic)\b|^\s+(?:(?:के|से|এর|తో|உடன்)\s+)?no\b/.test(after)) excluded.add(key);
      }
    }
  }
  let diet = user.diet;
  if (/\bjain\b/i.test(lower)) diet = "jain";
  else if (/\b(vegetarian|veg|vegan)\b/i.test(lower) && diet !== "jain") diet = "veg";
  else if (/\beggetarian\b/i.test(lower) && diet === "nonveg") diet = "eggetarian";
  if (/\bvegan\b/i.test(lower)) { excluded.add("dairy"); excluded.add("egg"); }
  const amount = lower.match(/(?:\b(?:under|below|up to|budget(?:\s+of)?)\s*₹?\s*|₹\s*|\b(?:rs\.?|inr)\s*)(\d{1,7})\b/i)?.[1];
  return { ...user, diet, allergens: JSON.stringify([...excluded]), defaultBudget: Math.min(user.defaultBudget, amount ? Number(amount) : user.defaultBudget) };
}
