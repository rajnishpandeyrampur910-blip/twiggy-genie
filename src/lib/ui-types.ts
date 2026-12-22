import type { z } from "zod";
import type { cartOutput, dishSchema, dietSchema } from "./commerce-schemas";
import type { ChatEvent, OrderView, Preview, Recommendation, CancellationQuote } from "./chat-protocol";
import type { VoiceLanguage } from "./voice-languages";
import type { MealPlan } from "./group-cart-types";

export type Diet = z.infer<typeof dietSchema>;
export type Cart = z.infer<typeof cartOutput>;
export type Dish = z.infer<typeof dishSchema>;
export type { ChatEvent, OrderView, Preview, Recommendation };
export type PublicUser = {
  id: string; email: string; name: string; address: string; city: string;
  phone: string | null; profileComplete: boolean;
  lat: number; lng: number; diet: Diet; allergens: string[]; defaultBudget: number;
};
export type CatalogRestaurant = {
  id: string; name: string; city: string; cuisine: string; description: string;
  rating: number; priceBand: number; isOpen: boolean;
};
export type CatalogMenu = { restaurant: { id: string; name: string }; dishes: Dish[] };
export type ChatMessage = {
  id: string; role: "user" | "assistant"; text: string;
  language?: VoiceLanguage;
  traces?: { id: string; name: string; input: Record<string, unknown>; output?: unknown; ok?: boolean }[];
  previews?: Preview[];
  recommendations?: Recommendation[];
  orders?: OrderView[];
  plans?: MealPlan[];
  cancellations?: CancellationQuote[];
};
