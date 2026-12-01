import { describe, expect, it } from "vitest";

import { discountPercent } from "@/lib/pricing";
import { buildOrderMessage, whatsappLink } from "@/lib/whatsapp";

describe("WhatsApp order messages", () => {
  it("builds the Russian dress message exactly as specified", () => {
    expect(buildOrderMessage({ lang: "ru", kind: "dress", name: "Товар из таблицы", sku: "LB-009", size: "L" })).toBe(
      'Здравствуйте! Хочу заказать платье "Товар из таблицы", артикул LB-009, размер L. Подскажите, пожалуйста, доступно ли оно для заказа?',
    );
  });

  it("builds the Azerbaijani dress message exactly as specified", () => {
    expect(buildOrderMessage({ lang: "az", kind: "dress", name: "Cədvəldən məhsul", sku: "LB-009", size: "L" })).toBe(
      'Salam! "Cədvəldən məhsul" donunu sifariş etmək istəyirəm. Artikül: LB-009, ölçü: L. Zəhmət olmasa, sifariş üçün mövcud olub-olmadığını bildirin.',
    );
  });

  it("includes the chosen colour and size in both languages", () => {
    expect(
      buildOrderMessage({ lang: "ru", kind: "dress", name: "Товар из таблицы", sku: "LB-009", size: "L", color: "Чёрный" }),
    ).toBe(
      'Здравствуйте! Хочу заказать платье "Товар из таблицы", артикул LB-009, цвет чёрный, размер L. Подскажите, пожалуйста, доступно ли оно для заказа?',
    );
    expect(
      buildOrderMessage({ lang: "az", kind: "dress", name: "Cədvəldən məhsul", sku: "LB-009", size: "L", color: "Qara" }),
    ).toBe(
      'Salam! "Cədvəldən məhsul" donunu sifariş etmək istəyirəm. Artikül: LB-009, rəng: qara, ölçü: L. Zəhmət olmasa, sifariş üçün mövcud olub-olmadığını bildirin.',
    );
  });

  it("links to the boutique number with the text encoded", () => {
    const url = whatsappLink('Salam! "Cədvəldən məhsul" ölçü: L');
    expect(url.startsWith("https://wa.me/994706520292?text=")).toBe(true);
    expect(decodeURIComponent(url.split("?text=")[1] ?? "")).toBe('Salam! "Cədvəldən məhsul" ölçü: L');
  });
});

describe("discounts", () => {
  it("computes the requested discount (180 → 145 = 19%)", () => {
    expect(discountPercent(180, 145)).toBe(19);
  });
  it("does not discount a missing or zero old price", () => {
    expect(discountPercent(0, 145)).toBe(0);
  });
});
