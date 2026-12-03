import { createServerFn } from "@tanstack/react-start";
import { CATALOG_STALE_MS } from "@/config/catalog";
import { readCatalog, type CatalogResult } from "./catalog-source";

// Public inventory only; cache settled values for one minute. Never share a pending
// promise between worker requests: the runtime may end its originating request first.
let cached: { expires: number; value: CatalogResult } | null = null;
export const getCatalog = createServerFn({ method: "GET" }).handler(async () => {
  if (cached && cached.expires > Date.now()) return cached.value;
  const value = await readCatalog();
  cached = { value, expires: Date.now() + CATALOG_STALE_MS };
  return value;
});
