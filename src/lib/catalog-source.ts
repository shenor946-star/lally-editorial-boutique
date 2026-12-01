import { CATALOG_CSV_URL } from "@/config/catalog";
import { parseProductsCsv, type Product } from "@/data/products";

export type CatalogResult = { products: Product[]; error: boolean };

export async function readCatalog(fetcher: typeof fetch = fetch): Promise<CatalogResult> {
  try {
    const response = await fetcher(CATALOG_CSV_URL, { signal: AbortSignal.timeout(12_000), redirect: "follow" });
    if (!response.ok) throw new Error(`Catalog source HTTP ${response.status}`);
    return { products: parseProductsCsv(await response.text()), error: false };
  } catch (error) {
    console.error("Catalog could not be loaded", error instanceof Error ? error.message : "Unknown error");
    return { products: [], error: true };
  }
}
