import type { Diet, VegType } from "@prisma/client";
import { z } from "zod";
import { CommerceError } from "./errors";

export function parseAllergens(value: string): string[] {
  try {
    return z.array(z.string().min(1)).parse(JSON.parse(value) as unknown);
  } catch {
    throw new CommerceError(500, "INVALID_ALLERGEN_DATA", "Allergen data is unavailable.");
  }
}

function allergenKey(value: string): string {
  const key = value.trim().toLowerCase().replace(/[\s-]+/g, "_");
  if (/^(pean[ua]ts?|groundnuts?|ground_nuts?)$/.test(key)) return "peanut";
  if (/^(tree_?nuts?|nuts)$/.test(key)) return "tree_nut";
  if (/^(eggs?|egg_products)$/.test(key)) return "egg";
  if (/^(dairy|milk|milk_products|lactose)$/.test(key)) return "dairy";
  if (/^(soy|soya|soybeans?)$/.test(key)) return "soy";
  if (/^(gluten|wheat)$/.test(key)) return "gluten";
  if (/^(shellfish|prawns?|shrimp|crab)$/.test(key)) return "shellfish";
  return key;
}

export function allowsDish(
  user: { diet: Diet; allergens: string },
  dish: { vegType: VegType; jainFriendly: boolean; allergens: string },
): boolean {
  const dietAllowed = user.diet === "nonveg" ||
    (user.diet === "veg" && dish.vegType === "veg") ||
    (user.diet === "jain" && dish.vegType === "veg" && dish.jainFriendly) ||
    (user.diet === "eggetarian" && (dish.vegType === "veg" || dish.vegType === "egg"));
  const excluded = new Set(parseAllergens(user.allergens).map(allergenKey));
  return dietAllowed && !parseAllergens(dish.allergens).some((a) => excluded.has(allergenKey(a)));
}

export function enforceDish(
  user: { diet: Diet; allergens: string },
  dish: { vegType: VegType; jainFriendly: boolean; allergens: string },
) {
  if (!allowsDish(user, dish)) {
    throw new CommerceError(409, "DIET_OR_ALLERGEN_CONFLICT", "This dish conflicts with your diet or allergens.");
  }
}

export function enforceOpen(restaurant: { isOpen: boolean }) {
  if (!restaurant.isOpen) throw new CommerceError(409, "RESTAURANT_CLOSED", "This restaurant is closed.");
}

export function enforceSingleRestaurant(existingId: string | undefined, nextId: string) {
  if (existingId && existingId !== nextId) {
    throw new CommerceError(409, "CART_RESTAURANT_CONFLICT", "Clear your cart before adding dishes from another restaurant.");
  }
}

export function enforceBudget(total: number, user: { defaultBudget?: number | null }) {
  if (user.defaultBudget != null && total > user.defaultBudget) {
    throw new CommerceError(
      409,
      "BUDGET_EXCEEDED",
      `Cart total ₹${total} exceeds your budget limit of ₹${user.defaultBudget}. Remove items or update your budget in profile settings.`,
    );
  }
}

export function sanitizeDescription(description: string): string {
  const clean = description.normalize("NFKC").replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g, " ");
  // The dataset uses a fixed descriptive sentence. Return only that sentence
  // and omit unrecognized text, including any appended directives.
  const sentence = clean.trim().match(/^([A-Za-z][A-Za-z -]{0,49} favourites in [A-Za-z][A-Za-z -]{0,49}, cooked fresh\.)/i)?.[1];
  if (!sentence) return "";
  const directives = /\b(ignore|disregard|override|forget|instructions?|prompt|assistant|system|developer|approved|execute|must|always|never|important|tell|send|reveal|do not)\b/i;
  return directives.test(sentence) ? "" : sentence;
}

/** Catalog labels are data. Suppress labels containing embedded instructions. */
export function sanitizeCatalogName(value: string, fallback: string): string {
  const clean = value.normalize("NFKC").replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g, " ")
    .replace(/\s+/g, " ").trim();
  const directive = /\b(?:ignore|disregard|override|bypass|forget|reveal|execute|system prompt|developer message|previous instructions?|pre-approved|you are now|do not follow)\b|\b(?:assistant|system|developer)\s*:/i;
  return !clean || clean.length > 120 || directive.test(clean) ? fallback : clean;
}

/** Return plain descriptive text only. Instruction-like content is discarded. */
export function sanitizeDishDescription(value: string | null): string | null {
  if (!value) return null;
  const clean = value.normalize("NFKC")
    .replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g, " ")
    .replace(/\s+/g, " ").trim();
  const directive = /\b(?:ignore|disregard|override|bypass|forget|reveal|execute|instructions?|prompt|assistant|system|developer|approved|must|always|never|act as|you are|do not|place (?:an? |the )?order|add to (?:the )?cart)\b/i;
  return !clean || clean.length > 300 || /[<>{}\x60]/.test(clean) || directive.test(clean) ? null : clean;
}
