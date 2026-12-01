import { Skeleton } from "@/components/ui/skeleton";
import { useLanguage } from "@/i18n/LanguageProvider";

export function CatalogLoading() {
  const { t } = useLanguage();
  return (
    <section className="pt-header" role="status" aria-label={t.catalog.loading}>
      <div className="mx-auto max-w-[1600px] px-5 py-6 md:px-10">
        <p className="mb-6 type-eyebrow text-muted-foreground">{t.catalog.loading}</p>
        <div className="grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-3 md:gap-x-8">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} aria-hidden="true">
              <Skeleton className="aspect-[4/5] rounded-none motion-reduce:animate-none" />
              <Skeleton className="mt-4 h-5 w-2/3 rounded-none motion-reduce:animate-none" />
              <Skeleton className="mt-3 h-4 w-1/3 rounded-none motion-reduce:animate-none" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function CatalogError() {
  const { t } = useLanguage();
  return <p role="alert" className="pt-header px-5 py-24 text-center text-muted-foreground">{t.catalog.loadError}</p>;
}
export function CatalogNotFound() {
  const { t } = useLanguage();
  return <p className="pt-header px-5 py-24 text-center text-muted-foreground">{t.catalog.empty}</p>;
}
