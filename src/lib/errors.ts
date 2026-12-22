import { ZodError } from "zod";

export class CommerceError extends Error {
  constructor(public readonly status: number, public readonly code: string, message: string) {
    super(message);
    this.name = "CommerceError";
  }
}

export function publicError(error: unknown): CommerceError {
  if (error instanceof CommerceError) return error;
  if (error instanceof ZodError || error instanceof SyntaxError) {
    return new CommerceError(400, "INVALID_INPUT", "Invalid request data.");
  }
  console.error("Request failed", error);
  return new CommerceError(500, "INTERNAL_ERROR", "An unexpected error occurred.");
}
