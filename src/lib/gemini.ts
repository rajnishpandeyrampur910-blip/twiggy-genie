import "server-only";
import { GoogleGenAI, type GenerateContentParameters } from "@google/genai";

export class GeminiProviderError extends Error {
  constructor(cause: unknown) {
    super("Gemini request failed.", { cause });
    this.name = "GeminiProviderError";
  }
}

function record(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null ? value as Record<string, unknown> : {};
}

function redactText(value: string, apiKey: string): string {
  return (apiKey ? value.split(apiKey).join("[REDACTED]") : value)
    .replace(/\b(?:AIza|AQ\.)[A-Za-z0-9_.-]{12,}/g, "[REDACTED]")
    .replace(/Bearer\s+[A-Za-z0-9._~-]+/gi, "Bearer [REDACTED]")
    .replace(/([?&](?:key|api_key|access_token)=)[^&\s]+/gi, "$1[REDACTED]");
}

function redactBody(value: unknown, apiKey: string): unknown {
  if (typeof value === "string") return redactText(value, apiKey);
  try {
    return JSON.parse(JSON.stringify(value, (key, item: unknown) => {
      if (/^(authorization|api.?key|access.?token|secret)$/i.test(key)) return "[REDACTED]";
      return typeof item === "string" ? redactText(item, apiKey) : item;
    }) ?? "null") as unknown;
  } catch {
    return "[Response body could not be serialized]";
  }
}

export async function logGeminiError(error: unknown, apiKey = "", label = "Gemini request failed") {
  const err = record(error);
  const response = err.response;
  const responseFields = record(response);
  const message = error instanceof Error ? error.message : String(err.message ?? error);
  let body: unknown = err.body ?? err.responseBody ?? responseFields.data ?? responseFields.body ?? err.error;
  if (response instanceof Response) {
    try { body = await response.clone().text(); } catch { /* The body may already be consumed. */ }
  }
  if (body === undefined) {
    try { body = JSON.parse(message) as unknown; } catch { body = null; }
  }
  console.error(label, {
    name: redactText(error instanceof Error ? error.name : String(err.name ?? "Error"), apiKey),
    message: redactText(message, apiKey),
    status: err.status ?? err.statusCode ?? responseFields.status ?? null,
    responseBody: redactBody(body, apiKey),
    stack: error instanceof Error ? redactText(error.stack ?? "", apiKey) : undefined,
  });
}

export async function* streamGemini(apiKey: string, params: GenerateContentParameters) {
  try {
    const ai = new GoogleGenAI({ apiKey });
    const stream = await ai.models.generateContentStream(params);
    for await (const chunk of stream) yield chunk;
  } catch (error) {
    if (!params.config?.abortSignal?.aborted) await logGeminiError(error, apiKey);
    throw new GeminiProviderError(error);
  }
}
