import type { ChatEvent } from "./ui-types";
import { chatEventSchema } from "./chat-protocol";

export class ApiError extends Error {
  constructor(message: string, public readonly status: number) { super(message); }
}

export async function api<T>(path: string, method = "GET", body?: unknown, signal?: AbortSignal,
  extraHeaders?: Record<string, string>): Promise<T> {
  const response = await fetch(path, {
    method, credentials: "same-origin", cache: "no-store", signal,
    headers: { ...extraHeaders, ...(body === undefined ? {} : { "Content-Type": "application/json" }) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const data = await response.json();
  if (!response.ok) throw new ApiError(data.error?.message ?? "Request failed.", response.status);
  return data as T;
}

export async function streamChat(
  body: unknown, onEvent: (event: ChatEvent) => void, signal: AbortSignal,
  onSearchQuery?: (query: string, scope?: string) => void,
) {
  const response = await fetch("/api/chat", {
    method: "POST", credentials: "same-origin", headers: {
      "Content-Type": "application/json", Accept: "application/x-ndjson",
    },
    body: JSON.stringify(body), signal,
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new ApiError(data.error?.message ?? "Chat request failed.", response.status);
  }
  const searchQuery = response.headers.get("X-Genie-Search-Query");
  const searchScope = response.headers.get("X-Genie-Search-Scope");
  if (!signal.aborted && searchQuery && searchQuery.length <= 200 &&
    searchScope && searchScope.length <= 12000) onSearchQuery?.(searchQuery, searchScope);
  if (!response.body) throw new Error("The chat stream is unavailable.");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let pending = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      pending += decoder.decode(value, { stream: !done });
      const lines = pending.split("\n");
      pending = lines.pop() ?? "";
      for (const line of lines) if (line.trim()) onEvent(chatEventSchema.parse(JSON.parse(line)));
      if (done) break;
    }
    if (pending.trim()) onEvent(chatEventSchema.parse(JSON.parse(pending)));
  } finally {
    reader.releaseLock();
  }
}
