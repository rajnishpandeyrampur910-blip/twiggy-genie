import "server-only";
import { z } from "zod";
import type { UserContext } from "./auth";
import { CommerceError } from "./errors";
import { prisma } from "./prisma";

export const ticketInput = z.strictObject({
  orderId: z.string().min(1).max(128).optional(),
  category: z.enum(["Delivery issue", "Missing or damaged items", "Account help", "Other"]),
  message: z.string().trim().min(10).max(2000),
});
export async function createTicket(user: UserContext, input: z.infer<typeof ticketInput>) {
  if (input.orderId && !await prisma.order.findFirst({ where: { id: input.orderId, userId: user.id }, select: { id: true } })) {
    throw new CommerceError(404, "ORDER_NOT_FOUND", "Order not found.");
  }
  return prisma.supportTicket.create({ data: { userId: user.id, ...input } });
}
export async function listTickets(user: UserContext) {
  return { tickets: await prisma.supportTicket.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 50 }) };
}
