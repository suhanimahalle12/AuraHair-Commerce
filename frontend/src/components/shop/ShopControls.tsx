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
export function FormatPills({ formats }: { formats: FilterOption[] }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const current = searchParams.get("format") ?? "";

  function select(value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (!value) params.delete("format");
    else params.set("format", value);
    params.delete("page");
    router.replace(`${pathname}${params.size ? `?${params}` : ""}`, { scroll: false });
  }

  return (
    <div className="flex flex-wrap items-center justify-center gap-2.5 py-5">
      {formats.map((f) => {
        const active = f.value === current;
        return (
          <button
            key={f.value}
            type="button"
            aria-pressed={active}
            onClick={() => select(f.value)}
            className={`rounded-full border px-[22px] py-[11px] font-body text-[12px] font-600 uppercase tracking-[0.1em] transition-all duration-300 ${
              active
                ? "border-oj-forest bg-oj-forest text-oj-sand"
                : "border-oj-forest/20 text-oj-forest hover:border-oj-forest hover:bg-oj-forest/5"
            }`}
          >
            {f.label}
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
      <legend className="mb-3 font-body text-[11px] font-700 uppercase tracking-[0.22em] text-oj-forest">
        {title}
      </legend>
      <div className="flex flex-col gap-2">
        {options.map((option) => {
          const active = current === option.value;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={active}
              onClick={() => setParams({ [param]: active ? null : option.value })}
              className={`w-fit font-body text-sm transition-colors ${
                active
                  ? "font-600 text-oj-gold underline underline-offset-4"
                  : "font-300 text-oj-ink/75 hover:text-oj-gold"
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
    "w-full min-w-0 border border-oj-forest/25 bg-white/60 px-3 py-2 font-body text-sm text-oj-ink outline-none focus:border-oj-gold";

  return (
    <fieldset>
      <legend className="mb-3 font-body text-[11px] font-700 uppercase tracking-[0.22em] text-oj-forest">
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
        <span className="text-oj-ink/40">–</span>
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
        className="mt-3 font-body text-[11px] font-600 uppercase tracking-[0.18em] text-oj-forest underline-offset-4 hover:text-oj-gold hover:underline"
      >
        Apply
      </button>
    </fieldset>
  );
}

export function ShopSidebar({ formats, hairTypes, concerns, ingredients }: ShopControlsProps) {
  const searchParams = useSearchParams();
  const setParams = useParamEditor();
  const hasFilters = ["format", "hairType", "concern", "ingredient", "minPrice", "maxPrice"].some(
    (k) => searchParams.has(k),
  );
  const [openOnMobile, setOpenOnMobile] = useState(false);

  return (
    <aside aria-label="Product filters" className="lg:w-56 lg:shrink-0">
      <button
        type="button"
        aria-expanded={openOnMobile}
        onClick={() => setOpenOnMobile((v) => !v)}
        className="mb-4 w-full border border-oj-forest/25 px-4 py-2.5 font-body text-[11px] font-600 uppercase tracking-[0.22em] text-oj-forest lg:hidden"
      >
        {openOnMobile ? "Hide filters" : "Filter"}
      </button>
      <div className={`flex-col gap-8 ${openOnMobile ? "flex" : "hidden"} lg:flex`}>
        {hasFilters ? (
          <button
            type="button"
            onClick={() =>
              setParams({
                format: null,
                hairType: null,
                concern: null,
                ingredient: null,
                minPrice: null,
                maxPrice: null,
              })
            }
            className="w-fit font-body text-[11px] font-600 uppercase tracking-[0.18em] text-oj-gold underline underline-offset-4"
          >
            Clear all filters
          </button>
        ) : null}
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
    <label className="flex items-center gap-3 font-body text-[11px] font-600 uppercase tracking-[0.18em] text-oj-forest">
      Sort
      <select
        value={current}
        onChange={(e) => setParams({ sort: e.target.value === "featured" ? null : e.target.value })}
        className="border border-oj-forest/25 bg-white/60 px-3 py-2 font-body text-xs normal-case tracking-normal text-oj-ink outline-none focus:border-oj-gold"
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
