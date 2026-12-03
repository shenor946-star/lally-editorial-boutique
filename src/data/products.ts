import Papa from "papaparse";
import type { Dictionary, Localized } from "@/i18n/translations";
import type { ItemKind } from "@/lib/whatsapp";

export type Size = string;
export type ColorId = string;
export type FilterId = string;
export type ProductColor = { id: ColorId; name: Localized; swatch: string; images: string[] };
export type Product = {
  sku: string;
  category: string;
  categoryLabel: string;
  isNew: boolean;
  name: Localized;
  description: Localized;
  sizes: Size[];
  price: number;
  oldPrice: number;
  currency: string;
  colors: ProductColor[];
  image: string;
};

const aliases: Record<string, string> = {
  dresses: "dresses", dress: "dresses", "платья": "dresses", "платье": "dresses", don: "dresses", donlar: "dresses",
  suits: "suits", suit: "suits", "костюмы": "suits", "костюм": "suits", kostyum: "suits", kostyumlar: "suits",
  casual: "casual", "повседневная": "casual", "повседневная одежда": "casual", "gündəlik": "casual", "gündəlik geyim": "casual",
  evening: "evening", "вечерняя": "evening", "вечерняя одежда": "evening", "вечерние платья": "evening", "axşam geyimi": "evening", "ziyafət geyimi": "evening",
  new: "new", "новинки": "new", "новинка": "new", "yeniliklər": "new", "yeni": "new",
};
const normalize = (value: string) => value.trim().toLocaleLowerCase().replace(/\s+/g, " ");
const localized = (value: string): Localized => ({ ru: value, az: value });
export const normalizeCategory = (value: string) => aliases[normalize(value)] ?? normalize(value);

export function categoryLabel(product: Pick<Product, "category" | "categoryLabel">, dictionary: Dictionary): string {
  const labels: Record<string, string> = dictionary.catalog.categories;
  return labels[product.category] ?? product.categoryLabel;
}

function shade(color: string): string {
  const key = normalize(color);
  if (["black", "чёрный", "черный", "qara"].includes(key)) return "var(--ink)";
  if (["white", "белый", "молочный", "ağ", "süd rəngi"].includes(key)) return "var(--milk)";
  if (["silver", "серебро", "серый", "boz", "gümüşü"].includes(key)) return "var(--silver)";
  if (["red", "красный", "qırmızı"].includes(key)) return "var(--swatch-red)";
  if (["blue", "синий", "голубой", "göy", "gőy millioner", "mavi"].includes(key)) return "var(--swatch-blue)";
  if (["green", "зелёный", "зеленый", "yaşıl"].includes(key)) return "var(--swatch-green)";
  if (["pink", "розовый", "çəhrayı"].includes(key)) return "var(--swatch-pink)";
  if (["beige", "бежевый", "bej", "cream", "кремовый", "krem"].includes(key)) return "var(--swatch-beige)";
  return "var(--silver)";
}

function numberCell(value: string): number {
  const text = value.trim().replace(/\s/g, "").replace(",", ".");
  return text ? Number(text) : NaN;
}

const columns = ["sku", "title", "category", "price", "old_price", "currency", "sizes", "color", "description", "image", "is_new", "active"];

/** Strict public-sheet adapter: never manufactures products or falls back to local inventory. */
export function parseProductsCsv(csv: string): Product[] {
  if (!csv.trim()) return [];
  const parsed = Papa.parse<Record<string, string>>(csv, { header: true, skipEmptyLines: "greedy", transformHeader: (h) => h.replace(/^\uFEFF/, "").trim() });
  if (parsed.errors.length || columns.some((c) => !parsed.meta.fields?.includes(c))) throw new Error("Invalid catalog CSV");
  const products = new Map<string, Product>();
  for (const row of parsed.data) {
    const cell = (key: string) => (row[key] ?? "").trim();
    if (cell("active").toLowerCase() !== "true") continue;
    const sku = cell("sku");
    const title = cell("title");
    const category = normalizeCategory(cell("category"));
    const price = numberCell(cell("price"));
    const images = [...new Set(cell("image").split(";").map((url) => url.trim()).filter((url) => /^https?:\/\//i.test(url)))];
    const image = images[0];
    if (!sku || !title || !category || !Number.isFinite(price) || price < 0 || !image) continue;
    const old = numberCell(cell("old_price"));
    const color = cell("color");
    const sizes = [...new Set(cell("sizes").split(/[,;|]/).map((s) => s.trim()).filter(Boolean))];
    const variant: ProductColor = { id: normalize(color), name: localized(color), swatch: shade(color), images };
    const existing = products.get(sku);
    if (existing) {
      const same = existing.colors.find((c) => c.id === variant.id);
      if (same) same.images = [...new Set([...same.images, ...images])];
      else existing.colors.push(variant);
      existing.sizes = [...new Set([...existing.sizes, ...sizes])];
      existing.isNew ||= cell("is_new").toLowerCase() === "true";
      continue;
    }
    products.set(sku, {
      sku, category, categoryLabel: cell("category"), price,
      oldPrice: Number.isFinite(old) && old > 0 ? old : 0,
      currency: cell("currency") || "AZN", sizes,
      isNew: cell("is_new").toLowerCase() === "true",
      name: localized(title), description: localized(cell("description")), colors: [variant], image,
    });
  }
  return [...products.values()];
}

export function productKind(p: Pick<Product, "category">): ItemKind {
  if (p.category === "suits") return "suit";
  if (p.category === "dresses" || p.category === "evening") return "dress";
  return "item";
}

export function filterProducts(products: Product[], filter?: FilterId): Product[] {
  if (!filter) return products;
  if (filter === "new") return products.filter((p) => p.isNew || p.category === "new");
  return products.filter((p) => p.category === filter);
}

/** Previous/next model in the supplied (already filtered) catalog order, wrapping at either end. */
export function productAtOffset(products: Product[], sku: string, direction: -1 | 1): Product | null {
  if (products.length < 2) return null;
  const index = products.findIndex((product) => product.sku === sku);
  if (index < 0) return null;
  return products[(index + direction + products.length) % products.length] ?? null;
}

export function catalogCategories(products: Product[], dictionary: Dictionary) {
  const unique = new Map<string, string>();
  for (const product of products) unique.set(product.category, categoryLabel(product, dictionary));
  if (products.some((p) => p.isNew)) unique.set("new", dictionary.catalog.categories.new);
  return [...unique].map(([id, label]) => ({ id, label }));
}
