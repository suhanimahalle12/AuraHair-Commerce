"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ProductCard } from "@/components/product/ProductCard";
import { RECENTLY_VIEWED_KEY } from "@/components/product/RecentlyViewedRecorder";
import type { ProductCardData } from "@/lib/catalog";

export function RecentlyViewedView() {
  const [cards, setCards] = useState<ProductCardData[] | null>(null);

  useEffect(() => {
    let slugs: string[] = [];
    try {
      const raw = localStorage.getItem(RECENTLY_VIEWED_KEY);
      const parsed = raw ? (JSON.parse(raw) as unknown) : [];
      slugs = Array.isArray(parsed) ? parsed.filter((s): s is string => typeof s === "string") : [];
    } catch {
      slugs = [];
    }
    if (slugs.length === 0) {
      setCards([]);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/products/cards", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ slugs }),
        });
        if (res.ok && !cancelled) {
          const body = (await res.json()) as { cards: ProductCardData[] };
          setCards(body.cards);
        }
      } catch {
        if (!cancelled) setCards([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (cards === null) {
    return (
      <p aria-busy="true" className="py-24 text-center font-body text-[12px] uppercase tracking-[0.28em] text-oj-muted">
        Retracing your steps…
      </p>
    );
  }

  if (cards.length === 0) {
    return (
      <div className="mx-auto flex max-w-xl px-6 sm:px-8 flex-col items-center gap-5 border border-oj-taupe/40 bg-oj-pearl py-20 text-center sm:py-24">
        <p className="font-display text-[32px] font-400 text-oj-forest">No footprints yet.</p>
        <p className="font-body text-[14px] font-300 leading-relaxed text-oj-ink/75">
          Formulas you view will gather here for easy return.
        </p>
        <Link
          href="/shop"
          className="oj-wipe mt-4 rounded-[2px] border border-oj-forest bg-oj-forest px-10 py-4 font-body text-[11px] font-600 uppercase tracking-[0.28em] text-oj-cream"
        >
          Explore the shop
        </Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-14 sm:gap-x-6 lg:grid-cols-4 lg:gap-x-8">
      {cards.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </div>
  );
}
