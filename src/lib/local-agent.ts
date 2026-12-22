import "server-only";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import type { UserContext } from "./auth";
import type { ChatEvent, ChatRequest, Recommendation } from "./chat-protocol";
import { executeScopedTool, type AgentToolName } from "./agent-tools";
import { getMenu } from "./commerce";
import { cartOutput, orderOutput, previewOutput, searchOutput } from "./commerce-schemas";
import { publicError } from "./errors";
import { cityCoordinates } from "./geo";
import { localGreeting, localMessage, voiceOrderStatus } from "./voice-messages";
import { normalizeLocalVoiceQuery } from "./local-voice-query";
import { isGreeting, isRomanized } from "./detect-voice-language";
import { dishTrust } from "./dish-trust";
import { contextualScore, getMealContext } from "./meal-context";
import { recommendationSchema } from "./chat-protocol";

type Emit = (event: ChatEvent) => void;
type Candidate = { card: Recommendation; score: number; matches: number };

const ignored = new Set([
  "a", "an", "the", "me", "my", "i", "am", "is", "are", "to", "for", "of", "in", "from", "at",
  "and", "or", "with", "please", "find", "show", "get", "give", "suggest", "recommend", "recommendation",
  "order", "add", "cart", "some", "something", "any", "nice", "food", "meal", "meals", "lunch", "dinner",
  "breakfast", "restaurant", "restaurants", "place", "places", "menu", "dish", "dishes", "under", "below",
  "budget", "rupees", "rs", "inr", "vegetarian", "veg", "jain", "eggetarian", "nonveg", "non", "vegan",
  "spicy", "quick", "fast", "light", "highly", "rated", "rating", "whatever", "they", "like", "want",
  "would", "could", "can", "office", "two", "three", "one", "four", "five", "without", "no", "avoid",
  "allergic", "allergy", "free", "of", "only", "open", "near", "today", "plates", "plate", "for", "up",
  ...Object.keys(cityCoordinates).map((city) => city.toLowerCase()),
]);
const allergens: Record<string, string[]> = {
  peanut: ["peanut", "peanuts", "groundnut", "groundnuts"],
  tree_nut: ["tree nut", "tree nuts", "tree_nut"],
  dairy: ["dairy", "milk"], soy: ["soy", "soya", "soybean"], gluten: ["gluten", "wheat"],
  egg: ["egg", "eggs"], shellfish: ["shellfish", "prawn", "prawns", "shrimp", "crab"],
};

function normalize(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9_]+/g, " ").trim();
}

function words(value: string) {
  return normalize(value).split(/\s+/).map((word) =>
    word.endsWith("ies") ? word.slice(0, -3) + "y" : word.endsWith("s") && word.length > 3 ? word.slice(0, -1) : word);
}

function requestExclusions(text: string): Set<string> {
  const excluded = new Set<string>();
  const lower = text.toLowerCase();
  for (const [key, names] of Object.entries(allergens)) {
    if (names.some((name) => {
      const index = lower.indexOf(name);
      if (index < 0) return false;
      const before = lower.slice(Math.max(0, index - 45), index);
      const after = lower.slice(index + name.length, index + name.length + 12);
      return /(?:\bno|\bwithout|\bavoid|\ballergic to|\ballergy to|\bfree of)\s+(?:[\w ,]+\s+and\s+)?$/.test(before) ||
        /^[ -]*free\b|^\s+allerg(?:y|ic)\b/.test(after);
    })) excluded.add(key);
  }
  return excluded;
}

function requestedBudget(text: string, limit: number) {
  const match = text.match(/(?:under|below|up to|budget(?:\s+of)?|₹|rs\.?|inr)\s*(?:₹\s*)?(\d{1,7})\b/i);
  return match ? Math.min(limit, Number(match[1])) : limit;
}

function requestedQuantity(text: string) {
  const numeric = text.match(/\b(?:order|add)\s+(\d{1,4})\b/i)?.[1] ??
    text.match(/\b(\d{1,4})\s*(?:x|plates?|servings?)\b/i)?.[1] ??
    text.match(/\bfor\s+(\d{1,4})\b/i)?.[1];
  const written = text.match(/\bfor\s+(one|two|three|four|five)\b/i)?.[1]?.toLowerCase();
  const counts: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5 };
  return numeric ? Number(numeric) : written ? counts[written] : 1;
}

export async function runLocalAgent(
  user: UserContext, request: ChatRequest, emit: Emit, signal: AbortSignal, completed: ReadonlySet<string>,
) {
  const language = request.language ?? "en-IN";
  const userText = request.messages.at(-1)?.text ?? "";
  const romanized = isRomanized(userText, language);
  const query = normalizeLocalVoiceQuery(userText, language);
  const text = query.text;
  const lower = text.toLowerCase();
  const say = (value: string) => emit({ type: "text_delta", text: value });
  const sayLocal = (key: Parameters<typeof localMessage>[1], values?: Record<string, string | number>) =>
    say(localMessage(language, key, values, romanized) + " ");
  const sayError = (code: string) => {
    if (code === "BUDGET_EXCEEDED") sayLocal("budget", { budget: user.defaultBudget });
    else if (code === "CART_RESTAURANT_CONFLICT") sayLocal("conflict");
    else if (code === "INVALID_QUANTITY" || code === "QUANTITY_LIMIT") sayLocal("quantity");
    else sayLocal("actionError");
  };
  if (isGreeting(userText)) {
    say(localGreeting(language, romanized));
    return;
  }
  if (!query.understood) {
    sayLocal("clarify", { city: user.city });
    return;
  }

  async function tool<T>(name: AgentToolName, input: Record<string, unknown>, schema: z.ZodType<T>, report = false) {
    signal.throwIfAborted();
    const id = randomUUID();
    emit({ type: "tool_call", id, name, input });
    try {
      const output = schema.parse(await executeScopedTool(name, user, input, request.confirmation));
      emit({ type: "tool_result", id, name, ok: true, output });
      return output;
    } catch (error) {
      const e = publicError(error);
      emit({ type: "tool_result", id, name, ok: false, output: { error: { code: e.code, message: e.message } } });
      if (report) sayError(e.code);
      return null;
    }
  }

  async function preview() {
    const result = await tool("preview_order", {}, previewOutput, true);
    if (result) {
      sayLocal("review");
      emit({ type: "preview_card", preview: result });
    }
    return result;
  }

  if (completed.has("place_order") || completed.has("cancel_order")) {
    if (completed.has("place_order") && language === "en-IN") say("Your order was placed. The order tracker has the latest status.");
    else sayLocal(completed.has("place_order") ? "placed" : "cancelled");
    return;
  }
  if (completed.has("preview_order")) {
    sayLocal("previewReady");
    return;
  }
  if (request.confirmation && /\b(confirm|place|yes)\b/i.test(text)) {
    const order = await tool("place_order", {
      confirmationId: request.confirmation.confirmationId, confirmHighValue: request.confirmation.confirmHighValue,
    }, orderOutput, true);
    if (order) {
      emit({ type: "order_placed", order });
      sayLocal("placed");
    }
    return;
  }
  const orderId = text.match(/\b(?:order(?:\s+id)?\s*[:#]?\s*|#)([a-z0-9-]{16,})\b/i)?.[1];
  if (/\b(cancel|track|status)\b/i.test(text)) {
    if (!orderId) { sayLocal("orderId"); return; }
    const cancel = /\bcancel\b/i.test(text);
    const order = await tool(cancel ? "cancel_order" : "track_order", { orderId }, orderOutput, true);
    if (order) {
      emit({ type: "order_status", order });
      sayLocal("status", { order: order.orderId, status: voiceOrderStatus(language, order.status, romanized) });
    }
    return;
  }
  const wantsPreview = /\b(checkout|check out|preview|review|place order|place my order)\b/i.test(text);
  if (wantsPreview && !/\b(add|find|suggest)\b/i.test(text)) {
    const cart = await tool("view_cart", {}, cartOutput);
    if (cart?.items.length) { await preview(); return; }
  }
  if (completed.has("add_to_cart")) {
    sayLocal("addedCart");
    if (/\b(order|checkout|preview|review)\b/i.test(text)) await preview();
    return;
  }

  const city = Object.keys(cityCoordinates).find((name) => lower.includes(name.toLowerCase())) ?? user.city;
  const restaurants = await tool("search_restaurants", { city, limit: 100 }, searchOutput);
  if (!restaurants) { sayLocal("catalogError"); return; }
  const open = restaurants.restaurants.filter((restaurant) => restaurant.isOpen);
  const budget = requestedBudget(text, user.defaultBudget);
  const quantity = requestedQuantity(text);
  if (quantity < 1 || quantity > 99) {
    sayLocal("quantity");
    return;
  }
  const excluded = requestExclusions(text);
  if (/\bvegan\b/i.test(text)) { excluded.add("dairy"); excluded.add("egg"); }
  const vegetarian = /\b(vegetarian|veg|vegan|jain)\b/i.test(text);
  const jain = /\bjain\b/i.test(text);
  const excludedWords = new Set([...excluded].flatMap((key) => allergens[key] ?? []).flatMap(words));
  const terms = [...new Set(words(text).filter((word) =>
    word && !ignored.has(word) && !excludedWords.has(word) && !/^\d+$/.test(word)))];
  const cart = await tool("view_cart", {}, cartOutput);
  if (!cart) { sayLocal("cartError"); return; }
  const context = await getMealContext(user.city, userText);
  const candidates: Candidate[] = [];
  for (let i = 0; i < open.length; i += 5) {
    signal.throwIfAborted();
    const menus = await Promise.all(open.slice(i, i + 5).map((restaurant) => getMenu(user, restaurant.id)));
    for (const menu of menus) {
      const r = menu.restaurant;
      const restaurantWords = new Set(words(`${r.name} ${r.cuisine}`));
      for (const dish of menu.dishes) {
        if ((vegetarian && dish.vegType !== "veg") || (jain && !dish.jainFriendly) ||
          (/\bspicy\b/i.test(text) && dish.spiceLevel < 3) ||
          dish.allergens.some((a) => excluded.has(a.toLowerCase())) || dish.price > budget) continue;
        const dishWords = new Set(words(dish.name));
        const matches = terms.filter((term) => dishWords.has(term) || restaurantWords.has(term)).length;
        const restaurantMatches = terms.filter((term) => restaurantWords.has(term)).length;
        // Prefer a dish-name match over a match assembled from the restaurant name.
        const dishNameMatch = terms.length > 0 && terms.every((term) => dishWords.has(term));
        const score = (dishNameMatch ? 100 : 0) + matches * 30 + restaurantMatches * 3 + dish.rating + r.rating / 2 - r.distanceKm / 10 +
          contextualScore(dish.name, context) -
          (/\b(quick|fast)\b/i.test(text) ? dish.prepMinutes / 3 : 0) +
          (/\bspicy\b/i.test(text) ? dish.spiceLevel * 2 : 0);
        candidates.push({
          card: { dishId: dish.id, name: dish.name, restaurantId: r.id, restaurantName: r.name,
            cuisine: r.cuisine, price: dish.price, prepMinutes: dish.prepMinutes, rating: dish.rating, vegType: dish.vegType,
            canAdd: r.city === user.city, trust: dishTrust(dish, budget,
              contextualScore(dish.name, context) > 0 && language === "en-IN"
                ? `Fits your preferences and budget, with a good match for ${context.period}.` : undefined) },
          score, matches,
        });
      }
    }
  }
  candidates.sort((a, b) => b.score - a.score || a.card.price - b.card.price || a.card.dishId.localeCompare(b.card.dishId));
  if (!candidates.length) {
    sayLocal("noResults", { city, budget });
    return;
  }
  const explicitAdd = /^(?:please\s+)?(?:add|order)\b|\b(?:can you|could you|please|i want to|i would like to)\s+(?:add|order)\b/i.test(text) &&
    !/\b(do not|don't|dont|never|no|not)\s+(?:add|order)\b/i.test(text);
  const specific = (candidate: Candidate) => terms.length > 0
    ? candidate.matches === terms.length
    : /\b(spicy|quick|fast|vegetarian|jain)\b/i.test(text);
  const namedNumber = text.match(/\b(?:from|at)\s+[^,.]*?\b(\d+)\b/i)?.[1];
  const best = candidates.find((candidate) => specific(candidate) &&
    (!namedNumber || words(candidate.card.restaurantName).includes(namedNumber)) &&
    (!cart.restaurantId || cart.restaurantId === candidate.card.restaurantId) &&
    cart.subtotal + candidate.card.price * quantity <= budget) ?? candidates[0];
  const fullMatch = specific(best) && (!namedNumber || words(best.card.restaurantName).includes(namedNumber));
  const compatibleCart = !cart.restaurantId || cart.restaurantId === best.card.restaurantId;
  const total = cart.subtotal + best.card.price * quantity;
  if (explicitAdd && fullMatch && city === user.city && compatibleCart && total <= budget) {
    const added = await tool("add_to_cart", { dishId: best.card.dishId, quantity }, cartOutput, true);
    if (added) {
      sayLocal("added", { quantity, dish: best.card.name, restaurant: best.card.restaurantName, total: added.subtotal });
      if (/\border\b/i.test(text)) await preview();
    }
    return;
  }
  const seen = new Set<string>();
  const picks = candidates.filter(({ card }) => {
    const key = normalize(card.name);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0, 3);
  if (explicitAdd && !compatibleCart) {
    sayLocal("conflict");
  } else if (explicitAdd && total > budget) {
    sayLocal("budget", { budget });
  } else {
    sayLocal(/\b(something nice|make it two)\b/i.test(text) ? "clarify" :
      terms.length && !fullMatch ? "alternatives" : "options", { city, budget });
  }
  if (!picks.length) return;
  const verified = await tool("recommend_dishes", { dishIds: picks.map((pick) => pick.card.dishId) },
    z.object({ recommendations: z.array(recommendationSchema) }), true);
  if (verified) {
    const allowed = new Set(verified.recommendations.map((card) => card.dishId));
    for (const pick of picks) {
      if (allowed.has(pick.card.dishId)) emit({ type: "recommendation_card", recommendation: pick.card });
    }
  }
}
