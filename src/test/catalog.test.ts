import Papa from "papaparse";
import { describe, expect, it, vi } from "vitest";
import { catalogCategories, filterProducts, normalizeCategory, parseProductsCsv, productAtOffset } from "@/data/products";
import { dictionaries } from "@/i18n/translations";
import { readCatalog } from "@/lib/catalog-source";
import { discountPercent, formatPrice } from "@/lib/pricing";

const headers = ["sku", "title", "category", "price", "old_price", "currency", "sizes", "color", "description", "image", "is_new", "active"];
const row = { sku: "LB-009", title: 'Модель "А", новая', category: "Donlar", price: "145", old_price: "180", currency: "AZN", sizes: "S, M, L", color: "Чёрный", description: "Описание, с запятой\nи переносом", image: "https://example.com/photo.jpg", is_new: "true", active: "true" };
const csv = (rows: Record<string, string>[]) => Papa.unparse({ fields: headers, data: rows.map((r) => headers.map((h) => r[h] ?? "")) });

describe("public Lally inventory", () => {
  it("parses quoted titles, commas and multiline descriptions with PapaParse", () => {
    const p = parseProductsCsv(csv([row]))[0];
    expect(p?.name.ru).toBe('Модель "А", новая');
    expect(p?.description.ru).toBe("Описание, с запятой\nи переносом");
    expect(p?.sku).toBe("LB-009");
  });
  it("shows ONLY active=true and hides false, blank and non-boolean values", () => {
    const products = parseProductsCsv(csv([row, { ...row, sku: "HIDDEN-1", active: "false" }, { ...row, sku: "HIDDEN-2", active: "" }, { ...row, sku: "HIDDEN-3", active: "1" }]));
    expect(products.map((p) => p.sku)).toEqual(["LB-009"]);
  });
  it("ignores empty rows and rows without an ID/title or usable price/image", () => {
    expect(parseProductsCsv(csv([{}, { ...row, sku: "" }, { ...row, title: "" }, { ...row, price: "bad" }, { ...row, image: "javascript:bad" }, row])).map((p) => p.sku)).toEqual(["LB-009"]);
  });
  it("keeps an empty table empty, without fallback products", () => {
    expect(parseProductsCsv("")).toEqual([]);
    expect(parseProductsCsv(csv([]))).toEqual([]);
    expect(parseProductsCsv(csv([{ ...row, active: "" }]))).toEqual([]);
  });
  it("maps RU/AZ categories and keeps custom categories for dynamic tabs", () => {
    expect(normalizeCategory("Платья")).toBe("dresses");
    expect(normalizeCategory("Donlar")).toBe("dresses");
    expect(normalizeCategory("Kostyumlar")).toBe("suits");
    const products = parseProductsCsv(csv([row, { ...row, sku: "LB-010", category: "Аксессуары", is_new: "false" }]));
    expect(catalogCategories(products, dictionaries.ru)).toEqual([{ id: "dresses", label: "Платья" }, { id: "аксессуары", label: "Аксессуары" }, { id: "new", label: "Новинки" }]);
    expect(filterProducts(products, "аксессуары").map((p) => p.sku)).toEqual(["LB-010"]);
  });
  it("sets new badges only from is_new=true", () => {
    const products = parseProductsCsv(csv([row, { ...row, sku: "LB-010", is_new: "false" }, { ...row, sku: "LB-011", category: "new", is_new: "" }]));
    expect(products.map((p) => p.isNew)).toEqual([true, false, false]);
    expect(filterProducts(products, "new").map((p) => p.sku)).toEqual(["LB-009", "LB-011"]);
  });
  it("preserves current and old numeric prices and currency", () => {
    const p = parseProductsCsv(csv([row]))[0];
    expect(p?.price).toBe(145);
    expect(p?.oldPrice).toBe(180);
    expect(discountPercent(p?.oldPrice ?? 0, p?.price ?? 0)).toBe(19);
    expect(formatPrice(145, "₼")).toBe("145 ₼");
  });
  it.each(["", "0"])("hides an old price and discount when old_price is %j", (value) => {
    const p = parseProductsCsv(csv([{ ...row, old_price: value }]))[0];
    expect(p?.oldPrice).toBe(0);
    expect(discountPercent(p?.oldPrice ?? -1, 145)).toBe(0);
  });
  it("defaults currency to AZN and accepts arbitrary numeric sizes", () => {
    const p = parseProductsCsv(csv([{ ...row, currency: "", sizes: "38|40|42|" }]))[0];
    expect(p?.currency).toBe("AZN");
    expect(p?.sizes).toEqual(["38", "40", "42"]);
    expect(parseProductsCsv(csv([row]))[0]?.sizes).toEqual(["S", "M", "L"]);
  });
  it("merges repeated SKU colours and photo angles without duplicate cards", () => {
    const products = parseProductsCsv(csv([row, { ...row, color: "Qara", image: "https://example.com/other.jpg" }, { ...row, image: "https://example.com/detail.jpg" }]));
    expect(products).toHaveLength(1);
    expect(products[0]?.colors.map((c) => c.name.ru)).toEqual(["Чёрный", "Qara"]);
    expect(products[0]?.colors[0]?.images).toEqual([row.image, "https://example.com/detail.jpg"]);
  });
  it("splits semicolon-separated photos, trims spaces and keeps the first as the catalog image", () => {
    const p = parseProductsCsv(csv([{ ...row, image: " https://example.com/front.jpg ; https://example.com/back.jpg ; ; https://example.com/detail.jpg " }]))[0];
    expect(p?.image).toBe("https://example.com/front.jpg");
    expect(p?.colors[0]?.images).toEqual(["https://example.com/front.jpg", "https://example.com/back.jpg", "https://example.com/detail.jpg"]);
  });
  it("keeps a single photo as a one-item gallery", () => {
    expect(parseProductsCsv(csv([row]))[0]?.colors[0]?.images).toEqual([row.image]);
  });
  it("merges photo lists for the same SKU/colour without losing angles", () => {
    const p = parseProductsCsv(csv([row, { ...row, image: `${row.image}; https://example.com/detail.jpg; https://example.com/back.jpg` }]))[0];
    expect(p?.colors[0]?.images).toEqual([row.image, "https://example.com/detail.jpg", "https://example.com/back.jpg"]);
  });
  it("loops within the supplied filtered products in both directions", () => {
    const products = parseProductsCsv(csv([
      row,
      { ...row, sku: "LB-010" },
      { ...row, sku: "SUIT-1", category: "suits" },
    ]));
    const dresses = filterProducts(products, "dresses");
    expect(productAtOffset(dresses, "LB-010", 1)?.sku).toBe("LB-009");
    expect(productAtOffset(dresses, "LB-009", -1)?.sku).toBe("LB-010");
    expect(productAtOffset(dresses, "SUIT-1", 1)).toBeNull();
    expect(productAtOffset([products[0]!], "LB-009", 1)).toBeNull();
  });
  it("rejects missing/malformed column headers rather than rendering empty cards", () => {
    expect(() => parseProductsCsv("title,price\nTest,145")).toThrow("Invalid catalog CSV");
  });
  it("loads CSV from the specified public sheet", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(csv([row])));
    expect((await readCatalog(fetcher)).products[0]?.sku).toBe("LB-009");
    expect(fetcher.mock.calls[0]?.[0]).toBe("https://docs.google.com/spreadsheets/d/16czMhAr_cUagIyj4_wtFY4ECAAEKkcLcVGduG00b2pg/gviz/tq?tqx=out:csv&sheet=Lally");
  });
  it("returns an error and no products when Google is unavailable", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response("unavailable", { status: 503 }));
    expect(await readCatalog(fetcher)).toEqual({ products: [], error: true });
    spy.mockRestore();
  });
});
