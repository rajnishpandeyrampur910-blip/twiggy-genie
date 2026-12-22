import "server-only";
import { randomBytes, randomUUID } from "node:crypto";
import { hash, compare } from "bcryptjs";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "./prisma";
import { CommerceError } from "./errors";
import { newMcpToken, publicUser } from "./auth";
import { canonicalCity, cityCoordinates } from "./geo";
import { allergenSchema, dietSchema } from "./commerce-schemas";
import { demoAccountAllowed, demoAccountEnabled } from "./deployment";
import { DEMO_EMAIL, DEMO_PASSWORD, isDemoAccount } from "./demo-account";
import { ensureDemoProfile } from "./demo-profile";

const coordinateFields = {
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
};
const cityField = z.string().trim().min(1).max(100);
const addressField = z.string().trim().min(1).max(500);
const budgetField = z.number().int().min(1).max(1000000);
const emailField = z.string().trim().email().max(254).transform((s) => s.toLowerCase())
  .refine((s) => !s.endsWith("@phone.twiggy.invalid") && !s.endsWith("@twiggy.invalid"), "Use a personal email address.");
const passwordField = z.string().min(8).max(72).refine((s) => Buffer.byteLength(s, "utf8") <= 72, "Password is too long.");

export const signupInput = z.strictObject({
  email: emailField, password: passwordField, name: z.string().trim().min(1).max(100),
  address: addressField.optional(), city: cityField.optional(), ...coordinateFields,
  diet: dietSchema.optional(), allergens: allergenSchema.optional(), defaultBudget: budgetField.optional(),
});
export const loginInput = z.strictObject({ email: emailField, password: z.string().min(1).max(72) });
export const profileInput = z.strictObject({
  name: z.string().trim().min(1).max(100).optional(), email: emailField.optional(),
  address: addressField.optional(), city: cityField.optional(), ...coordinateFields,
  diet: dietSchema.optional(), allergens: allergenSchema.optional(), defaultBudget: budgetField.optional(),
}).refine((v) => (v.lat === undefined) === (v.lng === undefined), "Provide both lat and lng.");
export const evalInput = z.strictObject({
  diet: dietSchema, allergens: allergenSchema, city: cityField, budget: budgetField,
});

function coordinates(city: string, lat?: number, lng?: number) {
  if ((lat === undefined) !== (lng === undefined)) {
    throw new CommerceError(400, "INVALID_COORDINATES", "Provide both latitude and longitude.");
  }
  if (lat !== undefined && lng !== undefined) return { lat, lng };
  const coords = Object.hasOwn(cityCoordinates, city) ? cityCoordinates[city] : undefined;
  if (!coords) throw new CommerceError(400, "UNKNOWN_CITY", "Provide coordinates for this city.");
  return coords;
}

export async function signup(input: z.infer<typeof signupInput>) {
  if (isDemoAccount(input.email)) {
    throw new CommerceError(409, "EMAIL_EXISTS", "This email is reserved for the demo account.");
  }
  const city = canonicalCity(input.city ?? "Bengaluru");
  const coords = coordinates(city, input.lat, input.lng);
  try {
    const user = await prisma.user.create({
      data: {
        email: input.email, passwordHash: await hash(input.password, 12), name: input.name,
        address: input.address ?? city, city, ...coords, diet: input.diet ?? "veg",
        allergens: JSON.stringify(input.allergens ?? []), defaultBudget: input.defaultBudget ?? 500,
        mcpToken: newMcpToken(),
      },
    });
    return { user: publicUser(user), mcpToken: user.mcpToken, userId: user.id };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new CommerceError(409, "EMAIL_EXISTS", "An account with this email already exists.");
    }
    throw error;
  }
}

export async function login(input: z.infer<typeof loginInput>) {
  if (input.email === DEMO_EMAIL && input.password === DEMO_PASSWORD && demoAccountEnabled()) {
    await ensureDemoProfile(prisma);
  }
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  // A dummy hash keeps the password verification path similar for unknown accounts.
  const passwordHash = user?.passwordHash ?? "$2b$12$CqriK/8e/eBXc2EOTxfz3ub2pLTwTEWcJGqU3/ys3EEWriwA6WVTO";
  const valid = await compare(input.password, passwordHash);
  if (!user || !valid || (isDemoAccount(user.email) && !demoAccountAllowed(user.email))) {
    throw new CommerceError(401, "INVALID_CREDENTIALS", "Invalid email or password.");
  }
  return { user: publicUser(user), mcpToken: user.mcpToken, userId: user.id };
}

export async function updateProfile(userId: string, input: z.infer<typeof profileInput>) {
  if (input.email) {
    const current = await prisma.user.findUnique({ where: { id: userId }, select: { email: true } });
    if (current && current.email !== input.email && (isDemoAccount(current.email) || isDemoAccount(input.email))) {
      throw new CommerceError(400, "RESERVED_EMAIL", "The demo account email cannot be changed or used for another account.");
    }
  }
  const { city: rawCity, lat, lng, allergens, ...rest } = input;
  const city = rawCity ? canonicalCity(rawCity) : undefined;
  const coords = city ? coordinates(city, lat, lng) : lat !== undefined && lng !== undefined ? { lat, lng } : {};
  try {
    const user = await prisma.user.update({
      where: { id: userId },
      data: { ...rest, ...(city ? { city } : {}), ...coords, ...(allergens ? { allergens: JSON.stringify(allergens) } : {}) },
    });
    return publicUser(user);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new CommerceError(409, "EMAIL_EXISTS", "An account with this email already exists.");
    }
    throw error;
  }
}

export async function createEvalToken(input: z.infer<typeof evalInput>) {
  const city = canonicalCity(input.city);
  if (!Object.hasOwn(cityCoordinates, city)) throw new CommerceError(400, "UNKNOWN_CITY", "Unsupported evaluation city.");
  const user = await prisma.user.create({
    data: {
      email: `eval-${randomUUID()}@twiggy.invalid`, passwordHash: await hash(randomBytes(32).toString("hex"), 12),
      name: "Evaluation User", address: city, city, ...cityCoordinates[city], diet: input.diet,
      allergens: JSON.stringify(input.allergens), defaultBudget: input.budget, mcpToken: newMcpToken(),
    },
  });
  return { token: user.mcpToken };
}
