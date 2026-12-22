"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client-api";

export function useCatalogResource<T>(url: string | null, scope: string, searchScope?: string) {
  const key = url ? JSON.stringify([url, scope, searchScope]) : "";
  const [result, setResult] = useState<{ key: string; data?: T; error?: string } | null>(null);
  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      api<T>(url, "GET", undefined, controller.signal, searchScope ? { "X-Genie-Search-Scope": searchScope } : undefined).then((data) => {
        if (!controller.signal.aborted) setResult({ key, data });
      }).catch((error: unknown) => {
        if (!controller.signal.aborted) setResult({ key, error: error instanceof Error ? error.message : "Could not load the catalog." });
      });
    }, 180);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [url, key, searchScope]);
  return result?.key === key ? { data: result.data, error: result.error, loading: false } :
    { data: undefined, error: undefined, loading: Boolean(url) };
}
