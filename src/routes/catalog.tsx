import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { catalogQueryOptions } from "@/lib/catalog-query";
import { CatalogLoading, CatalogError, CatalogNotFound } from "@/components/site/CatalogLoading";

import { editorialButton } from "@/components/site/button-styles";
import { ProductFigure } from "@/components/site/ProductFigure";
import { ProductModal, type ModalSelection } from "@/components/site/ProductModal";
import { Reveal } from "@/components/site/Reveal";
import { WhatsAppIcon } from "@/components/site/WhatsAppIcon";
import { catalogCategories, filterProducts, type FilterId } from "@/data/products";
import { useLanguage } from "@/i18n/LanguageProvider";
import { cn } from "@/lib/utils";
import { whatsappLink } from "@/lib/whatsapp";

type CatalogSearch = { category?: FilterId };

export const Route = createFileRoute("/catalog")({
  validateSearch: (search: Record<string, unknown>): CatalogSearch => {
    const c = search["category"];
    return typeof c === "string" && c.trim() ? { category: c.trim() } : {};
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(catalogQueryOptions),
  pendingComponent: CatalogLoading,
  pendingMs: 100,
  errorComponent: CatalogError,
  notFoundComponent: CatalogNotFound,
  head: () => ({
    meta: [
      { title: "Каталог — платья, костюмы, вечерняя одежда | LALLY BOUTIQUE" },
      {
        name: "description",
        content:
          "Каталог LALLY BOUTIQUE: платья, костюмы, повседневная и вечерняя одежда со скидками. Выберите размер и закажите через WhatsApp.",
      },
      { property: "og:title", content: "Каталог LALLY BOUTIQUE · Kataloq" },
      {
        property: "og:description",
        content: "Платья, костюмы и вечерние образы от 100 до 200 AZN. Заказ через WhatsApp, доставка по Баку и регионам.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CatalogPage,
});

function CatalogPage() {
  const { t } = useLanguage();
  const { category } = Route.useSearch();
  const [selected, setSelected] = useState<ModalSelection | null>(null);
  const { data } = useSuspenseQuery(catalogQueryOptions);
  const items = filterProducts(data.products, category);

  const tabs: { id: FilterId | undefined; label: string }[] = [
    { id: undefined, label: t.catalog.all },
    ...catalogCategories(data.products, t),
  ];

  return (
    <div className="pt-header">
      {/* Masthead — kept short so the first product row lands on the opening screen */}
      <section className="mx-auto max-w-[1600px] px-5 pb-5 pt-5 md:px-10 md:pb-5 md:pt-6">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
          <h1 className="overflow-hidden font-serif text-[13vw] font-medium leading-[0.8] tracking-[-0.03em] md:text-[5.5vw] 2xl:text-[6rem]">
            <span className="animate-letter inline-block pb-[0.06em]">{t.catalog.title}</span>
          </h1>
          <div className="animate-fade-up flex flex-wrap items-center gap-x-8 gap-y-1 [animation-delay:250ms]">
            <p className="type-eyebrow text-muted-foreground">{t.catalog.eyebrow}</p>
            <p className="type-eyebrow">{t.catalog.count(items.length)}</p>
          </div>
        </div>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">{t.catalog.intro}</p>
      </section>

      {/* Category filter */}
      <nav
        aria-label={t.nav.catalog}
        className="sticky top-[var(--header-h)] z-30 border-y border-border bg-background/90 backdrop-blur-md"
      >
        <ul className="mx-auto flex max-w-[1600px] gap-7 overflow-x-auto px-5 [scrollbar-width:none] md:gap-12 md:px-10">
          {tabs.map((tab) => {
            const active = tab.id === category;
            return (
              <li key={tab.id ?? "all"} className="shrink-0">
                <Link
                  to="/catalog"
                  search={tab.id ? { category: tab.id } : {}}
                  viewTransition={false}
                  resetScroll={false}
                  replace
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative block py-4 type-eyebrow transition-opacity duration-300",
                    active ? "opacity-100" : "opacity-50 hover:opacity-100",
                  )}
                >
                  {tab.label}
                  <span
                    className={cn(
                      "absolute inset-x-0 bottom-0 h-0.5 origin-left bg-foreground transition-transform duration-500",
                      active ? "scale-x-100" : "scale-x-0",
                    )}
                  />
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Products */}
      <section className="mx-auto max-w-[1600px] px-5 pb-28 pt-6 md:px-10 md:pb-40 md:pt-6">
        {items.length === 0 ? (
          <p className="py-32 text-center font-serif text-3xl italic text-muted-foreground">{data.error ? t.catalog.loadError : t.catalog.empty}</p>
        ) : (
          <div
            key={category ?? "all"}
            className="grid grid-cols-2 items-start gap-x-3 gap-y-14 md:grid-cols-3 md:gap-x-8 md:gap-y-20 lg:gap-x-12"
          >
            {items.map((product, i) => (
              <Reveal key={product.sku} delay={(i % 3) * 110} className={staggerClass(i)}>
                <ProductFigure product={product} index={i} onOpen={(product, color, photo) => setSelected({ product, color, photo })} />
              </Reveal>
            ))}
          </div>
        )}
      </section>

      {/* Help */}
      <section className="border-t border-border">
        <div className="mx-auto flex max-w-[1600px] flex-col items-start justify-between gap-8 px-5 py-20 md:flex-row md:items-end md:px-10 md:py-28">
          <Reveal>
            <h2 className="font-serif text-5xl leading-[0.95] md:text-7xl">{t.catalog.helpTitle}</h2>
            <p className="mt-5 max-w-md text-muted-foreground">{t.catalog.helpText}</p>
          </Reveal>
          <Reveal delay={120}>
            <a href={whatsappLink(t.wa.general)} target="_blank" rel="noopener noreferrer" className={editorialButton({ size: "lg" })}>
              <WhatsAppIcon className="h-4 w-4" />
              <span>{t.catalog.helpCta}</span>
            </a>
          </Reveal>
        </div>
      </section>

      <ProductModal
        selection={selected}
        products={items}
        onNavigate={(product) => setSelected({ product, color: product.colors[0]?.id ?? "", photo: 0 })}
        onClose={() => setSelected(null)}
      />
    </div>
  );
}

/** Gently lowers the middle column on desktop so the lookbook grid reads like a spread; phones stay even. */
function staggerClass(pos: number) {
  return pos % 3 === 1 ? "md:mt-12" : "md:mt-0";
}
