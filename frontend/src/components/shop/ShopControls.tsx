"use client";

import { useCallback, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

/**
 * Filter + sort controls for the PLP. All state lives in the URL, so results
 * are shareable, crawlable and server-rendered — the controls just edit
 * search params.
 */

export interface FilterOption {
  label: string;
  value: string;
}

interface ShopControlsProps {
  formats: FilterOption[];
  hairTypes: FilterOption[];
  concerns: FilterOption[];
  ingredients: FilterOption[];
}

const SORT_OPTIONS: FilterOption[] = [
  { label: "Featured", value: "featured" },
  { label: "Price · low to high", value: "price-asc" },
  { label: "Price · high to low", value: "price-desc" },
  { label: "Newest", value: "newest" },
  { label: "Top rated", value: "rating" },
];

/**
 * Horizontal pill filter row — shown above the product grid on the Shop page.
 * Matches the reference design's pill style exactly.
 */
export interface CategoryFilterOption extends FilterOption {
  image?: string;
  count?: number;
}

export function FormatPills({ formats }: { formats: CategoryFilterOption[] }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const currentFormat = searchParams.get("format") ?? "";
  const currentCategory = searchParams.get("category") ?? "";
  const current = currentCategory || currentFormat;

  function select(value: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("format");
    params.delete("category");
    if (value) {
      params.set("category", value);
    }
    params.delete("page");
    router.replace(`${pathname}${params.size ? `?${params}` : ""}`, { scroll: false });
  }

  return (
    <div className="flex flex-wrap items-center justify-center gap-2.5 py-6">
      {formats.map((f) => {
        const active = f.value === current || (!f.value && !current);
        return (
          <button
            key={f.value}
            type="button"
            aria-pressed={active}
            onClick={() => select(f.value)}
            className={`flex items-center gap-2 rounded-full border px-5 py-2.5 font-body text-[10.5px] font-600 uppercase tracking-[0.22em] transition-all duration-500 ${
              active
                ? "border-oj-forest bg-oj-forest text-oj-cream"
                : "border-oj-taupe/50 bg-white/70 text-oj-forest hover:border-oj-forest"
            }`}
          >
            {f.image ? (
              <span
                className="h-5 w-5 rounded-full bg-cover bg-center border border-white/30"
                style={{ backgroundImage: `url('${f.image}')` }}
              />
            ) : null}
            <span>{f.label}</span>
            {f.count !== undefined ? (
              <span className={`text-[10px] tracking-[0.06em] ${active ? "text-oj-sand/80" : "text-oj-muted"}`}>
                ({f.count})
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

function useParamEditor() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  return useCallback(
    (updates: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(updates)) {
        if (value === null || value === "") params.delete(key);
        else params.set(key, value);
      }
      params.delete("page"); // any filter/sort change restarts pagination
      router.replace(`${pathname}${params.size ? `?${params}` : ""}`, { scroll: false });
    },
    [router, pathname, searchParams],
  );
}

function FilterGroup({
  title,
  param,
  options,
}: {
  title: string;
  param: string;
  options: FilterOption[];
}) {
  const searchParams = useSearchParams();
  const setParams = useParamEditor();
  const current = searchParams.get(param);

  return (
    <fieldset>
      <legend className="mb-4 w-full border-b border-oj-taupe/40 pb-3 font-body text-[10.5px] font-600 uppercase tracking-[0.3em] text-oj-forest">
        {title}
      </legend>
      <div className="flex flex-col gap-2.5">
        {options.map((option) => {
          const active = current === option.value;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={active}
              onClick={() => setParams({ [param]: active ? null : option.value })}
              className={`w-fit font-body text-[13.5px] transition-colors duration-300 ${
                active
                  ? "font-600 text-oj-forest underline decoration-oj-gold underline-offset-[6px]"
                  : "font-300 text-oj-ink/75 hover:text-oj-forest"
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

function PriceFilter() {
  const searchParams = useSearchParams();
  const setParams = useParamEditor();
  const [min, setMin] = useState(searchParams.get("minPrice") ?? "");
  const [max, setMax] = useState(searchParams.get("maxPrice") ?? "");

  function apply() {
    setParams({ minPrice: min || null, maxPrice: max || null });
  }

  const inputClass =
    "w-full min-w-0 rounded-[2px] border border-oj-taupe/60 bg-white px-3 py-2.5 font-body text-sm text-oj-ink outline-none transition-colors duration-300 focus:border-oj-gold";

  return (
    <fieldset>
      <legend className="mb-4 w-full border-b border-oj-taupe/40 pb-3 font-body text-[10.5px] font-600 uppercase tracking-[0.3em] text-oj-forest">
        Price (₹)
      </legend>
      <div className="flex items-center gap-2">
        <label className="sr-only" htmlFor="filter-min-price">Minimum price in rupees</label>
        <input
          id="filter-min-price"
          type="number"
          inputMode="numeric"
          min={0}
          placeholder="Min"
          value={min}
          onChange={(e) => setMin(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && apply()}
          className={inputClass}
        />
        <span className="text-oj-taupe">–</span>
        <label className="sr-only" htmlFor="filter-max-price">Maximum price in rupees</label>
        <input
          id="filter-max-price"
          type="number"
          inputMode="numeric"
          min={0}
          placeholder="Max"
          value={max}
          onChange={(e) => setMax(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && apply()}
          className={inputClass}
        />
      </div>
      <button
        type="button"
        onClick={apply}
        className="mt-4 font-body text-[10.5px] font-600 uppercase tracking-[0.26em] text-oj-forest underline-offset-[6px] transition-colors hover:text-oj-gold-text hover:underline"
      >
        Apply
      </button>
    </fieldset>
  );
}

export function ShopSidebar({ formats, hairTypes, concerns, ingredients }: ShopControlsProps) {
  const searchParams = useSearchParams();
  const setParams = useParamEditor();
  const hasFilters = ["category", "format", "hairType", "concern", "ingredient", "minPrice", "maxPrice"].some(
    (k) => searchParams.has(k),
  );
  const [openOnMobile, setOpenOnMobile] = useState(false);

  return (
    <aside aria-label="Product filters" className="lg:w-60 lg:shrink-0">
      <button
        type="button"
        aria-expanded={openOnMobile}
        onClick={() => setOpenOnMobile((v) => !v)}
        className="mb-6 w-full rounded-[2px] border border-oj-forest/25 bg-white px-4 py-3.5 font-body text-[10.5px] font-600 uppercase tracking-[0.28em] text-oj-forest transition-colors hover:border-oj-forest lg:hidden"
      >
        {openOnMobile ? "Hide filters" : "Filter"}
      </button>
      <div className={`flex-col gap-10 ${openOnMobile ? "flex" : "hidden"} lg:flex`}>
        {hasFilters ? (
          <button
            type="button"
            onClick={() =>
              setParams({
                category: null,
                format: null,
                hairType: null,
                concern: null,
                ingredient: null,
                minPrice: null,
                maxPrice: null,
              })
            }
            className="w-fit font-body text-[10.5px] font-600 uppercase tracking-[0.26em] text-oj-gold-text underline underline-offset-[6px] transition-colors hover:text-oj-forest"
          >
            Clear all filters
          </button>
        ) : null}
        <FilterGroup title="Category" param="category" options={formats} />
        <FilterGroup title="Concern" param="concern" options={concerns} />
        <FilterGroup title="Format" param="format" options={formats} />
        <FilterGroup title="Hair type" param="hairType" options={hairTypes} />
        <FilterGroup title="Ingredient" param="ingredient" options={ingredients} />
        <PriceFilter />
      </div>
    </aside>
  );
}

export function SortSelect() {
  const searchParams = useSearchParams();
  const setParams = useParamEditor();
  const current = searchParams.get("sort") ?? "featured";

  return (
    <label className="flex items-center gap-3 font-body text-[10.5px] font-600 uppercase tracking-[0.26em] text-oj-muted">
      Sort
      <select
        value={current}
        onChange={(e) => setParams({ sort: e.target.value === "featured" ? null : e.target.value })}
        className="rounded-[2px] border border-oj-taupe/60 bg-white px-3.5 py-2.5 font-body text-[13px] normal-case tracking-normal text-oj-ink outline-none transition-colors duration-300 hover:border-oj-taupe focus:border-oj-gold"
      >
        {SORT_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
