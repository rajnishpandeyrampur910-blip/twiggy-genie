import { normalizeLocalVoiceQuery } from "./local-voice-query";
import type { VoiceLanguage } from "./voice-languages";
import { cleanSearchQuery } from "./voice-search-text";
import { constraintText } from "./constraint-text";

// Catalog terms keep the query useful for browsing without including spoken
// instructions, budgets, or excluded allergens in the search box.
const foodTerms = [
  "south indian", "north indian", "street food", "chinese", "seafood", "healthy", "desserts",
  "biryani", "dosa", "idli", "sambar", "vada", "pav", "paneer", "thali", "rice", "dal",
  "burger", "pizza", "noodles", "salad", "curry", "khichdi", "chaat", "upma", "paratha",
  "chicken", "mutton", "fish", "prawn", "egg", "pasta", "sandwich", "kebab", "tikka",
  "roti", "poha", "pakora", "bhaji", "puri", "manchurian", "jamun",
];
const modifiers = ["masala", "mysore", "rava", "plain", "butter", "tandoori", "chettinad", "hyderabadi", "kadai", "mushroom"];

export function voiceSearchQuery(transcript: string, language: VoiceLanguage) {
  // Translate common constraints before extracting catalog terms. Unknown
  // regional words can remain around a recognized dish name.
  const normalized = normalizeLocalVoiceQuery(constraintText(transcript), language);
  const text = normalized.text.toLowerCase()
    .replace(/\b(?:no|without|avoid|allergic to|free of)\s+(?:peanuts?|groundnuts?|eggs?|dairy|milk|soy|gluten|shellfish)\b/gi, " ");
  if (/\b(?:cancel|track|preview|status)\b/i.test(text)) return "";
  const known = [...new Set(foodTerms.filter((term) =>
    new RegExp("\\b" + term + "s?\\b", "i").test(text)))].join(" ");
  if (known) {
    const extra = modifiers.filter((word) => new RegExp("\\b" + word + "\\b", "i").test(text));
    return [...extra, known].join(" ");
  }
  if (!normalized.understood) return "";
  if (!/\b(?:find|show|recommend|suggest|want|craving|looking for)\b/i.test(text)) return "";
  const words = text.replace(/\b(?:under|below|up to|budget(?: of)?)\b.*$/i, " ")
    .replace(/\b(?:no|without|avoid|allergic to|free of)\b.*$/i, " ").match(/[a-z]+/g) ?? [];
  const stop = new Set(["find", "show", "recommend", "suggest", "want", "craving", "looking", "for", "me",
    "my", "a", "an", "the", "some", "please", "good", "best", "top", "rated", "meal", "meals", "food",
    "dish", "dishes", "veg", "vegetarian", "vegan", "jain", "order", "add", "cart", "to", "i", "would", "like"]);
  const query = cleanSearchQuery(words.filter((word) => !stop.has(word)).slice(0, 5).join(" "));
  return query || (/\b(?:meal|meals|food|dishes|veg|vegetarian)\b/i.test(text) ? "meals" : "");
}
