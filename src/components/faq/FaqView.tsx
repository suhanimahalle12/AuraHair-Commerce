"use client";

import { useMemo, useState } from "react";
import { SearchIcon } from "@/components/ui/Icons";

export interface FaqEntry {
  question: string;
  answer: string;
  category: string;
}

/** Searchable, categorized FAQ (CLAUDE.md §3.17) — filtering happens client-side. */
export function FaqView({ faqs }: { faqs: FaqEntry[] }) {
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  const categories = useMemo(() => [...new Set(faqs.map((f) => f.category))], [faqs]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return faqs.filter((f) => {
      const matchesQuery =
        q.length === 0 || f.question.toLowerCase().includes(q) || f.answer.toLowerCase().includes(q);
      const matchesCategory = !activeCategory || f.category === activeCategory;
      return matchesQuery && matchesCategory;
    });
  }, [faqs, query, activeCategory]);

  const grouped = useMemo(() => {
    const map = new Map<string, FaqEntry[]>();
    for (const f of visible) {
      map.set(f.category, [...(map.get(f.category) ?? []), f]);
    }
    return [...map.entries()];
  }, [visible]);

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8">
      <div className="flex items-center gap-3 border border-oj-forest/25 bg-white/60 px-5 py-4 focus-within:border-oj-gold">
        <SearchIcon className="h-4 w-4 shrink-0 text-oj-forest/60" />
        <label htmlFor="faq-search" className="sr-only">Search the FAQ</label>
        <input
          id="faq-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search questions…"
          className="w-full bg-transparent font-body text-sm text-oj-ink outline-none placeholder:text-oj-ink/40"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          aria-pressed={activeCategory === null}
          onClick={() => setActiveCategory(null)}
          className={`border px-4 py-2 font-body text-[11px] font-600 uppercase tracking-[0.14em] transition-colors ${activeCategory === null ? "border-oj-gold text-oj-gold" : "border-oj-forest/20 text-oj-ink/60 hover:text-oj-gold"}`}
        >
          All
        </button>
        {categories.map((c) => (
          <button
            key={c}
            type="button"
            aria-pressed={activeCategory === c}
            onClick={() => setActiveCategory(activeCategory === c ? null : c)}
            className={`border px-4 py-2 font-body text-[11px] font-600 uppercase tracking-[0.14em] transition-colors ${activeCategory === c ? "border-oj-gold text-oj-gold" : "border-oj-forest/20 text-oj-ink/60 hover:text-oj-gold"}`}
          >
            {c}
          </button>
        ))}
      </div>

      <p aria-live="polite" className="sr-only">
        {visible.length} questions shown
      </p>

      {grouped.length === 0 ? (
        <p className="py-10 text-center font-body text-sm text-oj-ink/60">
          Nothing matches — try a different word, or ask us via the contact page.
        </p>
      ) : (
        grouped.map(([category, entries]) => (
          <section key={category} aria-label={category}>
            <h2 className="mb-4 font-body text-[11px] font-700 uppercase tracking-[0.28em] text-oj-gold">
              {category}
            </h2>
            <div className="flex flex-col">
              {entries.map((f) => (
                <details key={f.question} className="group border-b border-oj-forest/10 py-4">
                  <summary className="cursor-pointer list-none font-body text-[15px] font-600 text-oj-forest transition-colors hover:text-oj-gold [&::-webkit-details-marker]:hidden">
                    {f.question}
                  </summary>
                  <p className="mt-3 font-body text-sm font-300 leading-relaxed text-oj-ink/80">
                    {f.answer}
                  </p>
                </details>
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
