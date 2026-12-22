import "server-only";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { hash } from "bcryptjs";
import { z } from "zod";
import { commerceTransaction } from "./commerce";
import { CommerceError } from "./errors";
import { assertPersonalAccount, newMcpToken, publicUser, type UserContext } from "./auth";
import { cityCoordinates } from "./geo";
import { prisma } from "./prisma";

export const phoneInput = z.strictObject({
  phone: z.string().regex(/^[6-9]\d{9}$/, "Enter a 10-digit Indian mobile number."),
  link: z.boolean().optional(),
});
export const verifyPhoneInput = z.strictObject({
  challenge: z.string().regex(/^[a-f0-9]{64}$/), code: z.string().regex(/^\d{4,10}$/), link: z.boolean().optional(),
});
const digest = (token: string) => createHash("sha256").update(token).digest("hex");
const demoEnabled = () => process.env.AUTH_DEMO_OTP === "true" ||
  (process.env.NODE_ENV !== "production" && process.env.AUTH_DEMO_OTP !== "false");
function twilioConfig() {
  const account = process.env.TWILIO_ACCOUNT_SID, secret = process.env.TWILIO_AUTH_TOKEN;
  const service = process.env.TWILIO_VERIFY_SERVICE_SID;
  if (!account || !secret || !service || !/^VA[0-9a-f]{32}$/i.test(service)) {
    throw new CommerceError(503, "SMS_UNAVAILABLE", "Phone verification is currently unavailable.");
  }
  return { account, secret, service };
}
async function verifyRequest(path: string, fields: Record<string, string>) {
  const { account, secret, service } = twilioConfig();
  const response = await fetch(`https://verify.twilio.com/v2/Services/${service}/${path}`, {
    method: "POST", headers: { Authorization: "Basic " + Buffer.from(account + ":" + secret).toString("base64"),
      "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(fields),
    signal: AbortSignal.timeout(10000), cache: "no-store",
  }).catch(() => { throw new CommerceError(503, "SMS_UNAVAILABLE", "Phone verification is currently unavailable."); });
  if (!response.ok) throw new CommerceError(400, "SMS_VERIFICATION_FAILED", "Verification failed. Request a new code if needed.");
  return z.object({ status: z.string() }).parse(await response.json());
}
export async function sendPhoneCode(phone: string, linkUser: UserContext | null) {
  if (linkUser) assertPersonalAccount(linkUser);
  const demo = demoEnabled();
  if (!demo) twilioConfig();
  const token = randomBytes(32).toString("hex");
  const challenge = await commerceTransaction(async (tx) => {
    const now = Date.now();
    const recent = await tx.phoneChallenge.findMany({ where: { phone, createdAt: { gt: new Date(now - 3600000) } },
      orderBy: { createdAt: "desc" }, take: 5 });
    if (recent.length >= 5 || recent.some((c) => now - c.createdAt.getTime() < 30000)) {
      throw new CommerceError(429, "OTP_RATE_LIMIT", "Please wait before requesting another code.");
    }
    return tx.phoneChallenge.create({ data: { tokenHash: digest(token), phone, userId: linkUser?.id,
      demo, expiresAt: new Date(now + 5 * 60000) } });
  });
  try {
    if (!demo) await verifyRequest("Verifications", { To: "+91" + phone, Channel: "sms" });
  } catch (error) {
    await prisma.phoneChallenge.update({ where: { id: challenge.id }, data: { used: true } });
    throw error;
  }
  return { challenge: token, demoCode: demo ? "1234" : undefined };
}

export async function verifyPhoneCode(token: string, code: string, linkUser: UserContext | null) {
  if (linkUser) assertPersonalAccount(linkUser);
  const challenge = await prisma.phoneChallenge.findUnique({ where: { tokenHash: digest(token) } });
  const invalid = () => new CommerceError(400, "INVALID_OTP", "Code is invalid or expired. Request a new code.");
  if (!challenge || challenge.userId !== (linkUser?.id ?? null) || (challenge.demo && !demoEnabled())) throw invalid();
  const attempt = await prisma.phoneChallenge.updateMany({ where: {
    id: challenge.id, used: false, attempts: { lt: 5 }, expiresAt: { gt: new Date() },
  }, data: { attempts: { increment: 1 } } });
  if (attempt.count !== 1) throw invalid();
  if (challenge.demo ? code !== "1234" :
    (await verifyRequest("VerificationCheck", { To: "+91" + challenge.phone, Code: code })).status !== "approved") throw invalid();
  const existing = await prisma.user.findUnique({ where: { phone: challenge.phone } });
  const passwordHash = !existing && !linkUser ? await hash(randomBytes(32).toString("hex"), 12) : "";
  return commerceTransaction(async (tx) => {
    const claimed = await tx.phoneChallenge.updateMany({ where: { id: challenge.id, used: false, expiresAt: { gt: new Date() } },
      data: { used: true } });
    if (claimed.count !== 1) throw invalid();
    const owner = await tx.user.findUnique({ where: { phone: challenge.phone } });
    if (linkUser && owner && owner.id !== linkUser.id) {
      throw new CommerceError(409, "PHONE_IN_USE", "This phone number belongs to another account.");
    }
    const user = linkUser ? await tx.user.update({ where: { id: linkUser.id }, data: { phone: challenge.phone } }) :
      owner ?? await tx.user.create({ data: { phone: challenge.phone, email: randomUUID() + "@phone.twiggy.invalid",
        passwordHash, name: "New user", address: "Bengaluru", city: "Bengaluru", ...cityCoordinates.Bengaluru,
        diet: "veg", profileComplete: false, mcpToken: newMcpToken() } });
    return { user: publicUser(user), userId: user.id };
  });
}
