"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useWishlist } from "@/components/wishlist/WishlistProvider";
import { ProductCard } from "@/components/product/ProductCard";
import type { ProductCardData } from "@/lib/catalog";

export function WishlistPageView() {
  const { slugs, ready, isMember } = useWishlist();
  const [cards, setCards] = useState<ProductCardData[] | null>(null);

  useEffect(() => {
    if (!ready) return;
    const list = [...slugs];
    if (list.length === 0) {
      setCards([]);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/products/cards", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ slugs: list.slice(0, 24) }),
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
  }, [ready, slugs]);

  if (!ready || cards === null) {
    return (
      <p aria-busy="true" className="py-24 text-center font-body text-[12px] uppercase tracking-[0.28em] text-oj-muted">
        Gathering your keepsakes…
      </p>
    );
  }

  if (cards.length === 0) {
    return (
      <div className="mx-auto flex max-w-xl px-6 sm:px-8 flex-col items-center gap-5 border border-oj-taupe/40 bg-oj-pearl py-20 text-center sm:py-24">
        <p className="font-display text-[32px] font-400 text-oj-forest">Nothing kept yet.</p>
        <p className="max-w-sm font-body text-[14px] font-300 leading-relaxed text-oj-ink/75">
          Tap the heart on any formula to keep it here{isMember ? "." : " — sign in to keep it across devices."}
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
    <>
      {!isMember ? (
        <p className="mb-10 text-center font-body text-[12px] tracking-[0.04em] text-oj-muted">
          Kept on this device.{" "}
          <Link href="/account/login?callbackUrl=/wishlist" className="text-oj-gold-text underline underline-offset-4 transition-colors hover:text-oj-forest">
            Sign in
          </Link>{" "}
          to keep your wishlist everywhere.
        </p>
      ) : null}
      <div className="grid grid-cols-2 gap-x-4 gap-y-14 sm:gap-x-6 lg:grid-cols-4 lg:gap-x-8">
        {cards.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </>
  );
}
