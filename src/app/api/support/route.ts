import { resolveUserFromRequest } from "@/lib/auth";
import { createTicket, listTickets, ticketInput } from "@/lib/support";
import { readJson, respond } from "@/lib/http";

export function GET(request: Request) {
  return respond(request, async () => listTickets(await resolveUserFromRequest(request)));
}
export function POST(request: Request) {
  return respond(request, async () => createTicket(await resolveUserFromRequest(request), await readJson(request, ticketInput)));
}
