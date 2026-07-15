import type { Metadata } from "next";
import { Suspense } from "react";
import { getShopPage, getSystemPageSeo, parseShopFilters, toProductCard } from "@/lib/catalog";
import { seoToMetadata } from "@/lib/seo";
import { ProductCard } from "@/components/product/ProductCard";
import { Reveal } from "@/components/ui/Reveal";
import { ShopSidebar, SortSelect } from "@/components/shop/ShopControls";
import { Pagination } from "@/components/shop/Pagination";
import { PRODUCT_FORMATS, HAIR_TYPES } from "@/models/Product";

export const dynamic = "force-dynamic";

const FORMAT_LABELS: Record<string, string> = {
  oil: "Hair oils",
  shampoo: "Cleansers",
  serum: "Serums",
  "scalp-treatment": "Scalp treatments",
  "hair-mask": "Masques",
};

const HAIR_TYPE_LABELS: Record<string, string> = {
  straight: "Straight",
  wavy: "Wavy",
  curly: "Curly",
  coily: "Coily",
  all: "All hair types",
};

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getSystemPageSeo("shop");
  return seoToMetadata(seo, {
    title: "Shop All Rituals | OJAS",
    description: "The complete OJAS range of Ayurvedic haircare.",
    path: "/shop",
  });
}

type SearchParams = Record<string, string | string[] | undefined>;

export default async function ShopPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const filters = parseShopFilters(params);
  const { products, total, page, pageCount, concernOptions, ingredientOptions } =
    await getShopPage(filters);

  return (
    <div className="mx-auto max-w-7xl px-6 py-14">
      <header className="mb-12 flex flex-col items-center gap-3 text-center">
        <p className="font-body text-[11px] font-600 uppercase tracking-[0.42em] text-oj-gold-text">
          The shop
        </p>
        <h1 className="font-display text-4xl font-500 text-oj-forest sm:text-5xl">All rituals</h1>
        <p className="max-w-lg font-body text-sm font-300 leading-relaxed text-oj-ink/75">
          Every formula, small-batch and honestly claimed. Filter by what your hair is asking for.
        </p>
      </header>

      <div className="flex flex-col gap-10 lg:flex-row">
        {/* Fallback reserves the sidebar column — no reflow when it hydrates (CLS). */}
        <Suspense fallback={<aside aria-hidden="true" className="hidden w-56 shrink-0 lg:block" />}>
          <ShopSidebar
            formats={PRODUCT_FORMATS.map((f) => ({ value: f, label: FORMAT_LABELS[f] ?? f }))}
            hairTypes={HAIR_TYPES.filter((h) => h !== "all").map((h) => ({
              value: h,
              label: HAIR_TYPE_LABELS[h] ?? h,
            }))}
            concerns={concernOptions.map((c) => ({ value: c.slug, label: c.title }))}
            ingredients={ingredientOptions.map((i) => ({ value: i.slug, label: i.name }))}
          />
        </Suspense>

        <div className="flex-1">
          <div className="mb-8 flex items-center justify-between gap-4">
            <p aria-live="polite" className="font-body text-xs text-oj-ink/75">
              {total} {total === 1 ? "ritual" : "rituals"}
            </p>
            <Suspense fallback={<div aria-hidden="true" className="h-9 w-44" />}>
              <SortSelect />
            </Suspense>
          </div>

          {products.length > 0 ? (
            <>
              <h2 className="sr-only">Products</h2>
              <div className="grid grid-cols-2 gap-x-6 gap-y-12 xl:grid-cols-3">
                {products.map(toProductCard).map((p, i) =>
                  i < 6 ? (
                    // Above the fold: no reveal delay, eager image (LCP).
                    <ProductCard key={p.id} product={p} priority={i < 3} />
                  ) : (
                    <Reveal key={p.id} delay={(i % 3) * 0.07}>
                      <ProductCard product={p} />
                    </Reveal>
                  ),
                )}
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center gap-4 py-24 text-center">
              <p className="font-display text-2xl text-oj-forest">Nothing matches that blend.</p>
              <p className="font-body text-sm font-300 text-oj-ink/75">
                Loosen a filter or two — the right ritual is close.
              </p>
            </div>
          )}

          <Pagination page={page} pageCount={pageCount} searchParams={params} />
        </div>
      </div>
    </div>
  );
}
