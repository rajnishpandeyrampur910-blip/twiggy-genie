import { z } from "zod";
import { resolveUserFromRequest } from "@/lib/auth";
import { addressInput, deleteAddress, listAddresses, saveAddress } from "@/lib/profile-services";
import { readJson, respond } from "@/lib/http";

const idInput = z.strictObject({ id: z.string().min(1).max(128) });
export function GET(request: Request) {
  return respond(request, async () => listAddresses(await resolveUserFromRequest(request)));
}
export function POST(request: Request) {
  return respond(request, async () => saveAddress(await resolveUserFromRequest(request), await readJson(request, addressInput)));
}
export function PATCH(request: Request) {
  return respond(request, async () => {
    const user = await resolveUserFromRequest(request);
    const { id, ...input } = await readJson(request, addressInput.extend(idInput.shape));
    return saveAddress(user, input, id);
  });
}
export function DELETE(request: Request) {
  return respond(request, async () => deleteAddress(await resolveUserFromRequest(request), (await readJson(request, idInput)).id));
}
