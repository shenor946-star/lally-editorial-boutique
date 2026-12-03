import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { useState } from "react";
import Papa from "papaparse";

import { ProductModal, type ModalSelection } from "@/components/site/ProductModal";
import { parseProductsCsv } from "@/data/products";
import { LanguageProvider } from "@/i18n/LanguageProvider";

const headers = ["sku", "title", "category", "price", "old_price", "currency", "sizes", "color", "description", "image", "is_new", "active"];
const makeRow = (sku: string, title: string) => ({
  sku,
  title,
  category: "dresses",
  price: "145",
  old_price: "180",
  currency: "AZN",
  sizes: "S,M,L",
  color: "Чёрный",
  description: `Описание ${title}`,
  image: `https://example.com/${sku}-front.jpg;https://example.com/${sku}-back.jpg`,
  is_new: "false",
  active: "true",
});
const rows = [makeRow("ONE", "Model 1"), makeRow("TWO", "Model 2"), makeRow("THREE", "Model 3")];
rows.push({ ...makeRow("ONE", "Model 1"), color: "Белый", image: "https://example.com/ONE-white.jpg" });
rows.push({ ...makeRow("TWO", "Model 2"), color: "Белый", image: "https://example.com/TWO-white.jpg" });
const products = parseProductsCsv(Papa.unparse({ fields: headers, data: rows.map((row) => headers.map((header) => row[header as keyof typeof row] ?? "")) }));

function Harness() {
  const first = products[0]!;
  const [selection, setSelection] = useState<ModalSelection>({ product: first, color: first.colors[0]?.id ?? "", photo: 0 });
  return (
    <LanguageProvider>
      <ProductModal
        selection={selection}
        products={products}
        onNavigate={(product) => setSelection({ product, color: product.colors[0]?.id ?? "", photo: 0 })}
        onClose={() => {}}
      />
    </LanguageProvider>
  );
}

const horizontalSwipe = (element: Element) => {
  fireEvent.touchStart(element, { touches: [{ clientX: 240, clientY: 160 }], changedTouches: [{ clientX: 240, clientY: 160 }] });
  fireEvent.touchEnd(element, { touches: [{ clientX: 80, clientY: 165 }], changedTouches: [{ clientX: 80, clientY: 165 }] });
};

afterEach(cleanup);

describe("catalog product modal navigation", () => {
  it("moves with arrows and loops from the last product to the first", () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole("button", { name: "Следующая модель" }));
    expect(screen.getByText("Model 2")).toBeInTheDocument();
    expect(screen.getByText("02 / 03")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Следующая модель" }));
    fireEvent.click(screen.getByRole("button", { name: "Следующая модель" }));
    expect(screen.getByText("Model 1")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Предыдущая модель" }));
    expect(screen.getByText("Model 3")).toBeInTheDocument();
    expect(screen.getByText("03 / 03")).toBeInTheDocument();
  });

  it("resets color, size and modal scroll for the next product", () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole("radio", { name: "Цвет: Белый" }));
    fireEvent.click(screen.getByRole("button", { name: "L" }));
    const dialog = screen.getByRole("dialog");
    dialog.scrollTop = 160;
    fireEvent.click(screen.getByRole("button", { name: "Следующая модель" }));
    expect(screen.getByRole("radio", { name: "Цвет: Чёрный" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("button", { name: "L" })).toHaveAttribute("aria-pressed", "false");
    expect(dialog.scrollTop).toBe(0);
  });

  it("keeps gallery swipes on photos and details swipes on products", () => {
    render(<Harness />);
    horizontalSwipe(screen.getByRole("img", { name: /Model 1/ }));
    expect(screen.getByText("Model 1")).toBeInTheDocument();
    expect(screen.getByText("01 / 03")).toBeInTheDocument();
    horizontalSwipe(screen.getByText("Описание Model 1"));
    expect(screen.getByText("Model 2")).toBeInTheDocument();
  });

  it("does not change products during vertical scrolling", () => {
    render(<Harness />);
    const description = screen.getByText("Описание Model 1");
    fireEvent.touchStart(description, { touches: [{ clientX: 200, clientY: 100 }], changedTouches: [{ clientX: 200, clientY: 100 }] });
    fireEvent.touchEnd(description, { touches: [{ clientX: 205, clientY: 300 }], changedTouches: [{ clientX: 205, clientY: 300 }] });
    expect(screen.getByText("Model 1")).toBeInTheDocument();
    expect(screen.getByText("01 / 03")).toBeInTheDocument();
  });
});
