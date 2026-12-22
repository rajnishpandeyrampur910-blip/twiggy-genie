import "server-only";
import { z } from "zod";
import type { FunctionDeclaration } from "@google/genai";
import type { UserContext } from "./auth";
import type { ChatRequest } from "./chat-protocol";
import { CommerceError } from "./errors";
import {
  addToCart, getMenu, placeOrder, previewOrder, searchRestaurants, trackOrder, viewCart,
} from "./commerce";
import { addInput, emptyInput, menuInput, orderInput, placeInput, searchInput } from "./commerce-schemas";
import { recommendDishes } from "./recommendations";
import { prisma } from "./prisma";
import { enforceBudget, enforceDish, enforceOpen } from "./guardrails";

type Confirmation = ChatRequest["confirmation"];

function defineTool<T>(schema: z.ZodType<T>, description: string, run: (user: UserContext, input: T, confirmation: Confirmation) => Promise<unknown>) {
  return {
    schema, description,
    execute: (user: UserContext, input: unknown, confirmation: Confirmation) => run(user, schema.parse(input), confirmation),
  };
}

export const agentTools = {
  search_restaurants: defineTool(searchInput, "Search open restaurants in the user's city or a specified city.", async (u, i) => {
    const result = await searchRestaurants(u, { ...i, limit: 100 });
    return { restaurants: result.restaurants.filter((r) => r.isOpen).slice(0, i.limit ?? 20) };
  }),
  get_menu: defineTool(menuInput, "Get an open restaurant's menu filtered for diet, allergens and budget.", async (u, i) => {
    const result = await getMenu(u, i.restaurantId);
    enforceOpen(result.restaurant);
    return { ...result, dishes: result.dishes.filter((d) => d.price <= u.defaultBudget) };
  }),
  recommend_dishes: defineTool(z.strictObject({ dishIds: z.array(z.string().min(1).max(128)).min(1).max(3) }),
    "Show verified recommendation cards for up to three dishes from a fetched menu.", (u, i) => recommendDishes(u, i.dishIds)),
  add_to_cart: defineTool(addInput, "Add a dish to the cart within the user's budget.", (u, i) => addToCart(u, i.dishId, i.quantity)),
  view_cart: defineTool(emptyInput, "View the current cart and subtotal.", (u) => viewCart(u)),
  preview_order: defineTool(emptyInput, "Create an itemized order preview for user confirmation.", (u) => previewOrder(u)),
  place_order: defineTool(placeInput, "Place a preview only after the user explicitly confirms it.", (u, i, confirmation) => {
    if (!confirmation || confirmation.confirmationId !== i.confirmationId) {
      throw new CommerceError(409, "CONFIRMATION_REQUIRED", "The user must explicitly confirm the preview before placing it.");
    }
    return placeOrder(u, i.confirmationId, confirmation.confirmHighValue && i.confirmHighValue === true);
  }),
  track_order: defineTool(orderInput, "Track an order by its ID.", (u, i) => trackOrder(u, i.orderId)),
  cancel_order: defineTool(orderInput, "Request cancellation through the confirmation dialog.", async () => {
    throw new CommerceError(409, "CONFIRMATION_REQUIRED", "Please confirm cancellation in the order tracker.");
  }),
} as const;

export type AgentToolName = keyof typeof agentTools;

export const functionDeclarations: FunctionDeclaration[] = Object.entries(agentTools).map(([name, tool]) => {
  const parameters = z.toJSONSchema(tool.schema, { target: "draft-7" });
  delete parameters.$schema;
  return { name, description: tool.description, parametersJsonSchema: parameters };
});

export function isAgentTool(name: string): name is AgentToolName {
  return Object.hasOwn(agentTools, name);
}

export async function executeScopedTool(name: AgentToolName, user: UserContext, input: unknown, confirmation: Confirmation) {
  if (name === "add_to_cart") {
    const { dishId, quantity } = addInput.parse(input);
    const dish = await prisma.dish.findUnique({ where: { id: dishId }, include: { restaurant: true } });
    if (!dish) throw new CommerceError(404, "DISH_NOT_FOUND", "Dish not found.");
    enforceOpen(dish.restaurant); enforceDish(user, dish);
    enforceBudget((await viewCart(user)).subtotal + dish.price * quantity, user);
  }
  if (name === "preview_order" || name === "place_order") {
    const cart = await viewCart(user);
    enforceBudget(cart.subtotal, user);
    const dishes = await prisma.dish.findMany({ where: { id: { in: cart.items.map((i) => i.dishId) } } });
    for (const dish of dishes) enforceDish(user, dish);
  }
  return agentTools[name].execute(user, input, confirmation);
}
