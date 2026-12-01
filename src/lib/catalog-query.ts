import { queryOptions } from "@tanstack/react-query";
import { CATALOG_STALE_MS } from "@/config/catalog";
import { getCatalog } from "./catalog.functions";

export const catalogQueryOptions = queryOptions({
  queryKey: ["public-catalog"], queryFn: () => getCatalog(), staleTime: CATALOG_STALE_MS,
  retry: false, refetchOnWindowFocus: false,
});
