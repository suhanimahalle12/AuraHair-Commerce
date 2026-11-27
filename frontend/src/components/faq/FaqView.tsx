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
    <div className="mx-auto flex max-w-3xl flex-col gap-10">
      <div className="flex items-center gap-4 rounded-[2px] border border-oj-taupe/60 bg-white px-5 py-4 transition-[border-color,box-shadow] duration-300 hover:border-oj-taupe focus-within:border-oj-gold focus-within:shadow-[0_0_0_3px_rgba(182,154,104,0.15)]">
        <SearchIcon className="h-4 w-4 shrink-0 text-oj-muted" />
        <label htmlFor="faq-search" className="sr-only">Search the FAQ</label>
        <input
          id="faq-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search questions…"
          className="w-full bg-transparent font-body text-sm text-oj-ink outline-none"
        />
      </div>

      <div className="flex flex-wrap justify-center gap-2.5">
        <button
          type="button"
          aria-pressed={activeCategory === null}
          onClick={() => setActiveCategory(null)}
          className={`rounded-full border px-5 py-2.5 font-body text-[10.5px] font-600 uppercase tracking-[0.2em] transition-all duration-300 ${activeCategory === null ? "border-oj-forest bg-oj-forest text-oj-cream" : "border-oj-taupe/50 bg-white text-oj-ink/80 hover:border-oj-forest hover:text-oj-forest"}`}
        >
          All
        </button>
        {categories.map((c) => (
          <button
            key={c}
            type="button"
            aria-pressed={activeCategory === c}
            onClick={() => setActiveCategory(activeCategory === c ? null : c)}
            className={`rounded-full border px-5 py-2.5 font-body text-[10.5px] font-600 uppercase tracking-[0.2em] transition-all duration-300 ${activeCategory === c ? "border-oj-forest bg-oj-forest text-oj-cream" : "border-oj-taupe/50 bg-white text-oj-ink/80 hover:border-oj-forest hover:text-oj-forest"}`}
          >
            {c}
          </button>
        ))}
      </div>

      <p aria-live="polite" className="sr-only">
        {visible.length} questions shown
      </p>

      {grouped.length === 0 ? (
        <p className="py-16 text-center font-display text-[22px] italic text-oj-muted">
          Nothing matches — try a different word, or ask us via the contact page.
        </p>
      ) : (
        grouped.map(([category, entries]) => (
          <section key={category} aria-label={category}>
            <h2 className="oj-eyebrow mb-2 mt-4">
              {category}
            </h2>
            <div className="flex flex-col border-t border-oj-taupe/40">
              {entries.map((f) => (
                <details key={f.question} className="group border-b border-oj-taupe/40">
                  <summary className="flex cursor-pointer list-none items-start justify-between gap-6 py-6 font-display text-[20px] font-500 leading-snug text-oj-forest transition-colors duration-300 hover:text-oj-gold-text sm:text-[22px] [&::-webkit-details-marker]:hidden after:mt-0.5 after:shrink-0 after:font-body after:text-[22px] after:font-200 after:leading-none after:text-oj-gold after:transition-transform after:duration-500 after:content-['+'] group-open:after:rotate-45">
                    {f.question}
                  </summary>
                  <p className="-mt-1 max-w-[64ch] pb-7 pr-10 font-body text-[14.5px] font-300 leading-[1.85] text-oj-ink/80">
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
