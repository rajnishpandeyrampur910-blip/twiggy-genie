import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import type { User } from "@prisma/client";
import { prisma } from "./prisma";
import { CommerceError } from "./errors";
import { demoAccountAllowed } from "./deployment";
import { isDemoAccount } from "./demo-account";
import { sessionSecret } from "./session-secret";

export const SESSION_COOKIE = "twiggy_session";
export type UserContext = Pick<User, "id" | "email" | "phone" | "profileComplete" | "name" | "address" | "city" | "lat" | "lng" | "diet" | "allergens" | "defaultBudget">;
const userSelect = {
  id: true, email: true, phone: true, profileComplete: true, name: true, address: true, city: true, lat: true,
  lng: true, diet: true, allergens: true, defaultBudget: true,
} as const;

function signingKey(): Uint8Array {
  const secret = sessionSecret();
  if (!secret || (process.env.NODE_ENV === "production" &&
    (secret === "twiggy-genie-secret-2026" || secret.length < 32))) {
    throw new Error("A strong AUTH_SECRET or JWT_SECRET must be configured.");
  }
  return createHash("sha256").update(secret).digest();
}

export function newMcpToken(): string {
  return randomBytes(32).toString("hex");
}

export async function signSession(userId: string): Promise<string> {
  return new SignJWT({}).setProtectedHeader({ alg: "HS256" }).setSubject(userId)
    .setIssuer("twiggy-genie").setAudience("twiggy-web").setIssuedAt().setExpirationTime("7d")
    .sign(signingKey());
}

function cookieToken(request: Request): string | undefined {
  return request.headers.get("cookie")?.split(";").map((part) => part.trim())
    .find((part) => part.startsWith(`${SESSION_COOKIE}=`))?.slice(SESSION_COOKIE.length + 1);
}

export async function resolveUserFromRequest(request: Request, options: { mcpOnly?: boolean } = {}): Promise<UserContext> {
  const authorization = request.headers.get("authorization");
  let token: string | undefined;
  if (authorization !== null) {
    const match = /^Bearer ([A-Za-z0-9._~-]+)$/i.exec(authorization);
    if (!match) throw new CommerceError(401, "UNAUTHORIZED", "A valid bearer token is required.");
    token = match[1];
  } else if (!options.mcpOnly) {
    token = cookieToken(request);
  }
  if (!token) throw new CommerceError(401, "UNAUTHORIZED", "Authentication required.");
  if (!options.mcpOnly && token.split(".").length === 3) {
    let subject: string | undefined;
    try {
      const { payload } = await jwtVerify(token, signingKey(), {
        algorithms: ["HS256"], issuer: "twiggy-genie", audience: "twiggy-web",
      });
      subject = payload.sub;
    } catch {
      throw new CommerceError(401, "UNAUTHORIZED", "Invalid or expired session.");
    }
    const user = subject ? await prisma.user.findUnique({ where: { id: subject }, select: userSelect }) : null;
    if (user && (!isDemoAccount(user.email) || demoAccountAllowed(user.email))) return user;
  } else {
    const user = await prisma.user.findUnique({ where: { mcpToken: token }, select: userSelect });
    if (user && (!isDemoAccount(user.email) || demoAccountAllowed(user.email))) return user;
  }
  throw new CommerceError(401, "UNAUTHORIZED", "Invalid or expired credentials.");
}

export function assertPersonalAccount(user: Pick<UserContext, "email">) {
  if (isDemoAccount(user.email)) {
    throw new CommerceError(403, "DEMO_ACCOUNT", "Personal sign-in methods cannot be linked to the shared demo account.");
  }
}

export async function resolveOptionalUser(request: Request): Promise<UserContext | null> {
  const hasSession = request.headers.get("cookie")?.split(";").some((part) => part.trim().startsWith(SESSION_COOKIE + "="));
  return request.headers.has("authorization") || hasSession ? resolveUserFromRequest(request) : null;
}

export function publicUser(user: UserContext) {
  return {
    id: user.id, email: user.email.endsWith("@phone.twiggy.invalid") ? "" : user.email,
    phone: user.phone, profileComplete: user.profileComplete, name: user.name, address: user.address, city: user.city,
    lat: user.lat, lng: user.lng, diet: user.diet,
    allergens: JSON.parse(user.allergens) as string[], defaultBudget: user.defaultBudget,
  };
}

export function requestOrigin(request: Request): string {
  if (process.env.APP_ORIGIN) return new URL(process.env.APP_ORIGIN).origin;
  const url = new URL(request.url);
  const host = request.headers.get("host");
  if (!host || !/^[A-Za-z0-9.:[\]-]+$/.test(host)) return url.origin;
  return new URL(`${url.protocol}//${host}`).origin;
}

export function enforceSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && origin !== requestOrigin(request)) {
    throw new CommerceError(403, "INVALID_ORIGIN", "Cross-origin requests are not allowed.");
  }
}
