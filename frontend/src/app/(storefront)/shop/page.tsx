import type { Metadata } from "next";
import { Suspense } from "react";
import { getShopPage, getSystemPageSeo, parseShopFilters, toProductCard } from "@/lib/catalog";
import { seoToMetadata } from "@/lib/seo";
import { ProductCard } from "@/components/product/ProductCard";
import { Reveal } from "@/components/ui/Reveal";
import { ShopSidebar, SortSelect, FormatPills } from "@/components/shop/ShopControls";
import { Pagination } from "@/components/shop/Pagination";
import { PRODUCT_FORMATS, HAIR_TYPES } from "@backend/models/Product";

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
  const { products, total, page, pageCount, concernOptions, ingredientOptions, categories } =
    await getShopPage(filters);

  // Map dynamic database categories (or fallback to product formats if DB is empty)
  const categoryOptions =
    categories && categories.length > 0
      ? categories.map((c) => ({
          value: c.slug,
          label: c.name,
          image: c.image,
          count: c.productCount,
        }))
      : PRODUCT_FORMATS.map((f) => ({ value: f, label: FORMAT_LABELS[f] ?? f }));

  return (
    <div>
      {/* ── Page header ────────────────────────────────────────────────── */}
      <div className="mx-auto max-w-7xl px-6 sm:px-8 lg:px-12 pb-8 pt-[clamp(56px,8vw,104px)] text-center">
        <p className="mb-5 font-body text-[10.5px] font-600 uppercase tracking-[0.34em] text-oj-gold-text">
          The Collection
        </p>
        <h1 className="font-display font-400 leading-none tracking-[-0.01em] text-oj-forest text-[clamp(42px,6.5vw,80px)]">
          All rituals
        </h1>
        <p className="mx-auto mt-6 max-w-[480px] font-body text-[14.5px] font-300 leading-[1.85] text-oj-ink/75">
          Pure Ayurvedic formulations handcrafted for scalp wellness and hair strength.
        </p>
      </div>

      {/* ── Format / Category pill filters ───────────────────────────────── */}
      <div className="mx-auto max-w-7xl px-6 sm:px-8 lg:px-12 border-b border-oj-taupe/30 pb-4">
        <Suspense>
          <FormatPills formats={[{ value: "", label: "All" }, ...categoryOptions]} />
        </Suspense>
      </div>

      {/* ── Main content: sidebar + grid ────────────────────────────────── */}
      <div className="mx-auto flex max-w-7xl px-6 sm:px-8 lg:px-12 flex-col gap-10 pb-[clamp(72px,10vw,128px)] pt-10 lg:flex-row lg:gap-14">
        {/* Sidebar for advanced filters */}
        <Suspense fallback={<aside aria-hidden="true" className="hidden w-60 shrink-0 lg:block" />}>
          <ShopSidebar
            formats={categoryOptions}
            hairTypes={HAIR_TYPES.filter((h) => h !== "all").map((h) => ({
              value: h,
              label: HAIR_TYPE_LABELS[h] ?? h,
            }))}
            concerns={concernOptions.map((c) => ({ value: c.slug, label: c.title }))}
            ingredients={ingredientOptions.map((i) => ({ value: i.slug, label: i.name }))}
          />
        </Suspense>

        <div className="flex-1">
          <div className="mb-10 flex items-center justify-between gap-4">
            <p aria-live="polite" className="font-body text-[11px] uppercase tracking-[0.22em] text-oj-muted">
              {total} {total === 1 ? "ritual" : "rituals"}
            </p>
            <Suspense fallback={<div aria-hidden="true" className="h-9 w-44" />}>
              <SortSelect />
            </Suspense>
          </div>

          {products.length > 0 ? (
            <>
              <h2 className="sr-only">Products</h2>
              <div className="grid grid-cols-2 gap-x-4 gap-y-14 sm:gap-x-6 xl:grid-cols-3 xl:gap-x-8">
                {products.map(toProductCard).map((p, i) =>
                  i < 8 ? (
                    <ProductCard key={p.id} product={p} priority={i < 4} />
                  ) : (
                    <Reveal key={p.id} delay={(i % 4) * 0.06}>
                      <ProductCard product={p} />
                    </Reveal>
                  ),
                )}
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center gap-4 border border-oj-taupe/40 bg-oj-pearl px-6 py-24 text-center">
              <p className="font-display text-[32px] font-400 text-oj-forest">Nothing matches that blend.</p>
              <p className="font-body text-[14px] font-300 leading-relaxed text-oj-ink/75">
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
