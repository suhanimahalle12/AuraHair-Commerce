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
      <p aria-busy="true" className="py-20 text-center font-body text-sm text-oj-ink/50">
        Gathering your keepsakes…
      </p>
    );
  }

  if (cards.length === 0) {
    return (
      <div className="flex flex-col items-center gap-5 py-20 text-center">
        <p className="font-display text-2xl text-oj-forest">Nothing kept yet.</p>
        <p className="max-w-sm font-body text-sm font-300 text-oj-ink/60">
          Tap the heart on any formula to keep it here{isMember ? "." : " — sign in to keep it across devices."}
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
    <>
      {!isMember ? (
        <p className="mb-8 text-center font-body text-xs text-oj-ink/50">
          Kept on this device.{" "}
          <Link href="/account/login?callbackUrl=/wishlist" className="text-oj-gold underline underline-offset-4">
            Sign in
          </Link>{" "}
          to keep your wishlist everywhere.
        </p>
      ) : null}
      <div className="grid grid-cols-2 gap-x-6 gap-y-12 lg:grid-cols-4">
        {cards.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </>
  );
}
