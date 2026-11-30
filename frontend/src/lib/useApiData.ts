import { useEffect, useState } from "react";
import { filterParams, getJson } from "./api";
import type { Filters } from "./types";

export function useApiData<T>(
  path: string,
  filters: Filters,
  includeCategory = true,
  extras: Record<string, string> = {},
) {
  const params = filterParams(filters, includeCategory);
  Object.entries(extras).forEach(([key, value]) => params.set(key, value));
  const query = params.toString();
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    getJson<T>(path, new URLSearchParams(query), controller.signal)
      .then(setData)
      .catch((cause: unknown) => {
        if (cause instanceof DOMException && cause.name === "AbortError") return;
        setError(cause instanceof Error ? cause.message : "Could not load analytics.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [path, query]);

  return { data, error, loading };
}
