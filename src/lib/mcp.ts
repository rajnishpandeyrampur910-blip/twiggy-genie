import "server-only";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { UserContext } from "./auth";
import { publicError } from "./errors";
import {
  addToCart, cancelOrder, getMenu, placeOrder, previewOrder, searchRestaurants, trackOrder, viewCart,
} from "./commerce";
import {
  addInput, cancelInput, cartOutput, emptyInput, menuInput, menuOutput, orderInput, orderOutput,
  placeInput, previewOutput, searchInput, searchOutput,
} from "./commerce-schemas";

async function toolResult<T extends Record<string, unknown>>(schema: z.ZodType<T>, run: () => Promise<unknown>) {
  try {
    const data = schema.parse(await run());
    return { structuredContent: data, content: [{ type: "text" as const, text: JSON.stringify(data) }] };
  } catch (error) {
    const e = publicError(error);
    return {
      isError: true,
      content: [{ type: "text" as const, text: JSON.stringify({ code: e.code, message: e.message }) }],
    };
  }
}

export function createCommerceMcpServer(user: UserContext) {
  const server = new McpServer({ name: "twiggy-genie", version: "1.0.0" });
  server.registerTool("search_restaurants", {
    description: "Search restaurants in a city, defaulting to the user's city.",
    inputSchema: searchInput, outputSchema: searchOutput,
  }, (input) => toolResult(searchOutput, () => searchRestaurants(user, input)));
  server.registerTool("get_menu", {
    description: "Get a restaurant's menu filtered for the user's diet and allergens.",
    inputSchema: menuInput, outputSchema: menuOutput,
  }, ({ restaurantId }) => toolResult(menuOutput, () => getMenu(user, restaurantId)));
  server.registerTool("add_to_cart", {
    description: "Add a compatible dish to the active cart.",
    inputSchema: addInput, outputSchema: cartOutput,
  }, ({ dishId, quantity }) => toolResult(cartOutput, () => addToCart(user, dishId, quantity)));
  server.registerTool("view_cart", {
    description: "View the active cart.",
    inputSchema: emptyInput, outputSchema: cartOutput,
  }, () => toolResult(cartOutput, () => viewCart(user)));
  server.registerTool("preview_order", {
    description: "Create a 10-minute order preview. Ask the user to confirm its contents and total before placing.",
    inputSchema: emptyInput, outputSchema: previewOutput,
  }, () => toolResult(previewOutput, () => previewOrder(user)));
  server.registerTool("place_order", {
    description: "Place a confirmed preview. For totals above ₹2000, obtain explicit extra confirmation and set confirmHighValue to true.",
    inputSchema: placeInput, outputSchema: orderOutput,
  }, ({ confirmationId, confirmHighValue }) =>
    toolResult(orderOutput, () => placeOrder(user, confirmationId, confirmHighValue)));
  server.registerTool("track_order", {
    description: "Track an order belonging to the user.",
    inputSchema: orderInput, outputSchema: orderOutput,
  }, ({ orderId }) => toolResult(orderOutput, () => trackOrder(user, orderId)));
  server.registerTool("cancel_order", {
    description: "Cancel an eligible order. For a preparation fee, obtain user confirmation of the refund and pass confirmedRefundPaise.",
    inputSchema: cancelInput, outputSchema: orderOutput,
  }, ({ orderId, confirmedRefundPaise }) => toolResult(orderOutput, () => cancelOrder(user, orderId, confirmedRefundPaise)));
  return server;
}
