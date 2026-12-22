import "server-only";
import { NextResponse } from "next/server";
import { z } from "zod";
import { enforceSameOrigin, SESSION_COOKIE, signSession } from "./auth";
import { CommerceError, publicError } from "./errors";

export async function readJson<T>(request: Request, schema: z.ZodType<T>): Promise<T> {
  const limit = 65536;
  if (Number(request.headers.get("content-length") ?? 0) > limit) {
    throw new CommerceError(413, "BODY_TOO_LARGE", "Request body is too large.");
  }
  const reader = request.body?.getReader();
  if (!reader) throw new CommerceError(400, "INVALID_INPUT", "A JSON body is required.");
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel();
      throw new CommerceError(413, "BODY_TOO_LARGE", "Request body is too large.");
    }
    chunks.push(value);
  }
  const value: unknown = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  return schema.parse(value);
}

export async function respond(request: Request, handler: () => Promise<unknown>): Promise<Response> {
  try {
    if (!["GET", "HEAD", "OPTIONS"].includes(request.method)) enforceSameOrigin(request);
    const result = await handler();
    if (result instanceof Response) return result;
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const e = publicError(error);
    return NextResponse.json({ error: { code: e.code, message: e.message } }, {
      status: e.status, headers: { "Cache-Control": "no-store" },
    });
  }
}

export async function sessionResponse(userId: string, body: unknown) {
  const response = NextResponse.json(body, { headers: { "Cache-Control": "no-store" } });
  response.cookies.set(SESSION_COOKIE, await signSession(userId), {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 7 * 86400,
  });
  return response;
}

export function logoutResponse() {
  const response = NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  response.cookies.set(SESSION_COOKIE, "", {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 0,
  });
  return response;
}
