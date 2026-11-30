import type { Filters } from "./types";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000/api";

export function filterParams(filters: Filters, includeCategory = true): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.startDate) params.set("start_date", filters.startDate);
  if (filters.endDate) params.set("end_date", filters.endDate);
  if (filters.branchIds.length) {
    filters.branchIds.forEach((id) => params.append("branch_ids", id));
  } else {
    params.append("branch_ids", "");
  }
  if (includeCategory) {
    if (filters.categories.length) {
      filters.categories.forEach((category) => params.append("categories", category));
    } else {
      params.append("categories", "");
    }
  }
  return params;
}

export async function getJson<T>(
  path: string,
  params?: URLSearchParams,
  signal?: AbortSignal,
): Promise<T> {
  const url = new URL(`${API_BASE}${path}`);
  if (params) url.search = params.toString();
  const response = await fetch(url, { signal });
  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const error = (await response.json()) as { detail?: string };
      if (error.detail) message = error.detail;
    } catch {
      message = `Request failed (${response.status})`;
    }
    throw new Error(message);
  }
  return (await response.json()) as T;
}

export function exportUrl(path: string, params: URLSearchParams): string {
  return `${API_BASE}${path}?${params.toString()}`;
}
