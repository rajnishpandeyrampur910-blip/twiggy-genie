import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { hash } from "bcryptjs";
import { createRemoteJWKSet, jwtVerify, SignJWT } from "jose";
import { NextResponse } from "next/server";
import { z } from "zod";
import { CommerceError } from "./errors";
import { assertPersonalAccount, newMcpToken, resolveUserFromRequest, SESSION_COOKIE, signSession } from "./auth";
import { cityCoordinates } from "./geo";
import { prisma } from "./prisma";
import { isDemoAccount } from "./demo-account";
import { sessionSecret } from "./session-secret";

const cookie = "twiggy_google_flow";
const keys = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));
const random = () => randomBytes(32).toString("base64url");
function config() {
  const id = process.env.GOOGLE_CLIENT_ID, secret = process.env.GOOGLE_CLIENT_SECRET;
  const redirect = process.env.GOOGLE_REDIRECT_URI;
  const sessionKey = sessionSecret();
  if (!id || !secret || !redirect || !sessionKey) {
    throw new CommerceError(503, "GOOGLE_UNCONFIGURED", "Google sign-in is not configured.");
  }
  const url = new URL(redirect);
  if (url.protocol !== "https:" && !(url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname))) {
    throw new CommerceError(503, "GOOGLE_UNCONFIGURED", "Google redirect must use HTTPS.");
  }
  const key = createHash("sha256").update("google-flow:" + sessionKey).digest();
  if (process.env.NODE_ENV === "production" && sessionKey.length < 32) {
    throw new CommerceError(503, "GOOGLE_UNCONFIGURED", "A strong session secret is required.");
  }
  return { id, secret, redirect, key, origin: url.origin };
}
export async function googleStart(request: Request, link: boolean) {
  const cfg = config();
  const user = link ? await resolveUserFromRequest(request) : null;
  if (user) assertPersonalAccount(user);
  const userId = user?.id ?? null;
  const state = random(), nonce = random(), verifier = random();
  const flow = await new SignJWT({ state, nonce, verifier, userId }).setProtectedHeader({ alg: "HS256" })
    .setIssuer("twiggy-google").setExpirationTime("10m").sign(cfg.key);
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({ client_id: cfg.id, redirect_uri: cfg.redirect, response_type: "code",
    scope: "openid email profile", state, nonce, code_challenge_method: "S256",
    code_challenge: createHash("sha256").update(verifier).digest("base64url") }).toString();
  const response = link ? NextResponse.json({ url: url.toString() }) : NextResponse.redirect(url);
  response.cookies.set(cookie, flow, { httpOnly: true, secure: cfg.origin.startsWith("https:"),
    sameSite: "lax", path: "/api/auth/google", maxAge: 600 });
  return response;
}
const flowSchema = z.object({ state: z.string(), nonce: z.string(), verifier: z.string(), userId: z.string().nullable() });
const identity = z.object({ sub: z.string().min(1), email: z.string().email(), email_verified: z.literal(true),
  nonce: z.string(), name: z.string().optional() });
export async function googleCallback(request: Request) {
  const cfg = config();
  const failure = (code: string) => {
    const response = NextResponse.redirect(new URL("/?authError=" + code, cfg.origin));
    response.cookies.set(cookie, "", { path: "/api/auth/google", maxAge: 0 });
    return response;
  };
  try {
    const params = new URL(request.url).searchParams;
    const raw = request.headers.get("cookie")?.split(";").map((v) => v.trim()).find((v) => v.startsWith(cookie + "="))?.slice(cookie.length + 1);
    if (!raw || !params.get("code") || !params.get("state")) return failure("google_failed");
    const { payload } = await jwtVerify(raw, cfg.key, { algorithms: ["HS256"], issuer: "twiggy-google" });
    const flow = flowSchema.parse(payload);
    if (flow.state !== params.get("state")) return failure("google_failed");
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", { method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({
        code: params.get("code")!, client_id: cfg.id, client_secret: cfg.secret, redirect_uri: cfg.redirect,
        grant_type: "authorization_code", code_verifier: flow.verifier,
      }), signal: AbortSignal.timeout(10000), cache: "no-store" });
    if (!tokenResponse.ok) return failure("google_failed");
    const { id_token } = z.object({ id_token: z.string() }).parse(await tokenResponse.json());
    const verified = await jwtVerify(id_token, keys, { algorithms: ["RS256"], audience: cfg.id,
      issuer: ["https://accounts.google.com", "accounts.google.com"] });
    const claims = identity.parse(verified.payload);
    if (claims.nonce !== flow.nonce) return failure("google_failed");
    const email = claims.email.toLowerCase();
    if (isDemoAccount(email)) return failure("account_exists");
    let user;
    if (flow.userId) {
      const current = await resolveUserFromRequest(request);
      assertPersonalAccount(current);
      if (current.id !== flow.userId) return failure("google_failed");
      const owner = await prisma.user.findUnique({ where: { googleSub: claims.sub } });
      if (owner && owner.id !== current.id) return failure("google_in_use");
      user = await prisma.user.update({ where: { id: current.id }, data: { googleSub: claims.sub } });
    } else {
      user = await prisma.user.findUnique({ where: { googleSub: claims.sub } });
      if (!user) {
        if (await prisma.user.findUnique({ where: { email } })) return failure("account_exists");
        user = await prisma.user.create({ data: { googleSub: claims.sub, email,
          name: (claims.name?.trim() || "Google user").slice(0, 100), passwordHash: await hash(random(), 12),
          address: "Bengaluru", city: "Bengaluru", ...cityCoordinates.Bengaluru, diet: "veg",
          profileComplete: false, mcpToken: newMcpToken() } });
      }
    }
    const response = NextResponse.redirect(new URL(user.profileComplete ? "/" : "/?accountSetup=1", cfg.origin));
    response.cookies.set(cookie, "", { path: "/api/auth/google", maxAge: 0 });
    response.cookies.set(SESSION_COOKIE, await signSession(user.id), { httpOnly: true,
      secure: cfg.origin.startsWith("https:"), sameSite: "lax", path: "/", maxAge: 7 * 86400 });
    return response;
  } catch { return failure("google_failed"); }
}
