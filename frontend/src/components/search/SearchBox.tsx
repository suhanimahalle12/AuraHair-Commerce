"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { formatPaise } from "@/lib/money";
import { SearchIcon } from "@/components/ui/Icons";
import type { SearchResults } from "@/lib/search";

/**
 * Debounced live search (CLAUDE.md §3.9): a dropdown of instant hits while
 * typing; the URL (?q=) keeps the server-rendered full results in sync.
 */
export function SearchBox({ initialQuery }: { initialQuery: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const [value, setValue] = useState(initialQuery);
  const [results, setResults] = useState<SearchResults | null>(null);
  const [open, setOpen] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  function onChange(next: string) {
    setValue(next);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      const q = next.trim();
      router.replace(q ? `${pathname}?q=${encodeURIComponent(q)}` : pathname, { scroll: false });
      if (q.length < 2) {
        setResults(null);
        setOpen(false);
        return;
      }
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
        if (res.ok) {
          const body = (await res.json()) as SearchResults;
          setResults(body);
          setOpen(true);
        }
      } catch {
        // Autocomplete failure is silent; the full results page still works.
      }
    }, 300);
  }

  const quickProducts = results?.products.slice(0, 4) ?? [];
  const quickPosts = results?.posts.slice(0, 2) ?? [];

  return (
    <div ref={rootRef} className="relative mx-auto w-full max-w-xl">
      <div className="flex items-center gap-4 rounded-[2px] border border-oj-taupe/60 bg-white px-6 py-4.5 transition-[border-color,box-shadow] duration-300 focus-within:border-oj-gold focus-within:shadow-[0_0_0_4px_rgba(182,154,104,0.12)]">
        <SearchIcon className="h-5 w-5 shrink-0 text-oj-gold" />
        <label htmlFor="site-search" className="sr-only">
          Search rituals, ingredients and articles
        </label>
        <input
          id="site-search"
          type="search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => results && setOpen(true)}
          placeholder="Search rituals, ingredients, articles…"
          autoComplete="off"
          className="w-full bg-transparent font-body text-base font-300 tracking-[0.01em] text-oj-ink outline-none placeholder:text-oj-muted/70"
        />
      </div>

      {open && results && results.total > 0 ? (
        <div className="absolute inset-x-0 top-full z-40 mt-2 overflow-hidden rounded-[2px] border border-oj-taupe/40 bg-white shadow-[0_30px_60px_-30px_rgba(35,29,23,0.35)]">
          {quickProducts.length > 0 ? (
            <ul aria-label="Product suggestions">
              {quickProducts.map((p) => (
                <li key={p.id}>
                  <Link
                    href={`/products/${p.slug}`}
                    onClick={() => setOpen(false)}
                    className="flex items-center justify-between gap-4 px-6 py-3.5 transition-colors duration-300 hover:bg-oj-cream"
                  >
                    <span className="font-display text-[17px] text-oj-forest">{p.name}</span>
                    <span className="font-body text-[12px] tracking-[0.04em] text-oj-muted">
                      {formatPaise(p.minPricePaise)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
          {quickPosts.length > 0 ? (
            <ul aria-label="Journal suggestions" className="border-t border-oj-taupe/30">
              {quickPosts.map((p) => (
                <li key={p.slug}>
                  <Link
                    href={`/journal/${p.slug}`}
                    onClick={() => setOpen(false)}
                    className="block px-6 py-3.5 transition-colors duration-300 hover:bg-oj-cream"
                  >
                    <span className="font-body text-[10px] font-600 uppercase tracking-[0.28em] text-oj-gold-text">
                      Journal ·{" "}
                    </span>
                    <span className="font-display text-[17px] text-oj-forest">{p.title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
