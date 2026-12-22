import { z } from "zod";
import { idSchema, orderOutput, previewOutput } from "./commerce-schemas";
import { voiceLanguageCodes } from "./voice-languages";
import { dishTrustSchema } from "./dish-trust";
import { mealPlanSchema } from "./group-cart-types";

export const chatRequestSchema = z.strictObject({
  messages: z.array(z.strictObject({
    role: z.enum(["user", "assistant"]), text: z.string().min(1).max(6000),
  })).min(1).max(30).refine((messages) => messages.at(-1)?.role === "user", "The last message must be from the user."),
  confirmation: z.strictObject({ confirmationId: idSchema, confirmHighValue: z.boolean() }).optional(),
  language: z.enum(voiceLanguageCodes).optional(),
});

export const recommendationSchema = z.strictObject({
  dishId: z.string(), name: z.string(), restaurantId: z.string(), restaurantName: z.string(),
  cuisine: z.string(), price: z.number().int().positive(), prepMinutes: z.number().int().positive(),
  vegType: z.enum(["veg", "egg", "nonveg"]).optional(),
  rating: z.number(), canAdd: z.boolean(), trust: dishTrustSchema.optional(),
});
export const cancellationQuoteSchema = z.strictObject({
  orderId: z.string(), status: orderOutput.shape.status, allowed: z.boolean(),
  refundPaise: z.number().int().nonnegative(), feePaise: z.number().int().nonnegative(), note: z.string(),
});
export type CancellationQuote = z.infer<typeof cancellationQuoteSchema>;

export const chatEventSchema = z.discriminatedUnion("type", [
  z.strictObject({ type: z.literal("tool_call"), id: z.string(), name: z.string(), input: z.record(z.string(), z.unknown()) }),
  z.strictObject({ type: z.literal("tool_result"), id: z.string(), name: z.string(), ok: z.boolean(), output: z.unknown() }),
  z.strictObject({ type: z.literal("text_delta"), text: z.string() }),
  z.strictObject({ type: z.literal("text_reset") }),
  z.strictObject({ type: z.literal("recommendation_card"), recommendation: recommendationSchema }),
  z.strictObject({ type: z.literal("meal_plan_card"), plan: mealPlanSchema }),
  z.strictObject({ type: z.literal("model_usage"), inputTokens: z.number().int().nonnegative(),
    outputTokens: z.number().int().nonnegative() }),
  z.strictObject({ type: z.literal("agent_mode"), mode: z.enum(["local", "gemini"]) }),
  z.strictObject({ type: z.literal("preview_card"), preview: previewOutput }),
  z.strictObject({ type: z.literal("order_placed"), order: orderOutput }),
  z.strictObject({ type: z.literal("order_status"), order: orderOutput }),
  z.strictObject({ type: z.literal("cancel_card"), quote: cancellationQuoteSchema }),
  z.strictObject({ type: z.literal("error"), message: z.string() }),
]);

export type ChatRequest = z.infer<typeof chatRequestSchema>;
export type ChatEvent = z.infer<typeof chatEventSchema>;
export type Preview = z.infer<typeof previewOutput>;
export type OrderView = z.infer<typeof orderOutput>;
export type Recommendation = z.infer<typeof recommendationSchema>;
