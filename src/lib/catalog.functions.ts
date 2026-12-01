import { createServerFn } from "@tanstack/react-start";
import { CATALOG_STALE_MS } from "@/config/catalog";
import { readCatalog, type CatalogResult } from "./catalog-source";

// Public inventory only; no session data. Deduplicate concurrent reads and cache for one minute.
let cached: { expires: number; value: CatalogResult } | null = null;
let pending: Promise<CatalogResult> | null = null;
export const getCatalog = createServerFn({ method: "GET" }).handler(async () => {
  if (cached && cached.expires > Date.now()) return cached.value;
  if (pending) return pending;
  pending = readCatalog();
  try {
    const value = await pending;
    cached = { value, expires: Date.now() + CATALOG_STALE_MS };
    return value;
  } finally {
    pending = null;
  }
});
