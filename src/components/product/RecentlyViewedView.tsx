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
      <p aria-busy="true" className="py-20 text-center font-body text-sm text-oj-ink/50">
        Retracing your steps…
      </p>
    );
  }

  if (cards.length === 0) {
    return (
      <div className="flex flex-col items-center gap-5 py-20 text-center">
        <p className="font-display text-2xl text-oj-forest">No footprints yet.</p>
        <p className="font-body text-sm font-300 text-oj-ink/60">
          Formulas you view will gather here for easy return.
        </p>
        <Link
          href="/shop"
          className="mt-2 border border-oj-forest bg-oj-forest px-8 py-3.5 font-body text-[11px] font-600 uppercase tracking-[0.28em] text-oj-sand transition-colors duration-500 hover:bg-oj-forest-deep"
        >
          Explore the shop
        </Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-x-6 gap-y-12 lg:grid-cols-4">
      {cards.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </div>
  );
}
