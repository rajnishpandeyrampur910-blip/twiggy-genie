"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/client-api";

export function useProfileResource<T>(path: string) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((n) => n + 1), []);
  useEffect(() => {
    let active = true;
    api<T>(path).then((value) => { if (active) { setData(value); setError(""); } })
      .catch((e: unknown) => { if (active) setError(e instanceof Error ? e.message : "Could not load this information."); });
    return () => { active = false; };
  }, [path, version]);
  return { data, error, reload };
}
