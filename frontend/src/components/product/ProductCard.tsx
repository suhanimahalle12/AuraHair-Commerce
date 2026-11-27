"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useCart } from "@/components/cart/CartProvider";
import { RatingStars } from "@/components/product/RatingStars";
import { WishlistButton } from "@/components/wishlist/WishlistButton";
import { QuickViewModal } from "@/components/product/QuickView";
import { BottleIllustration } from "@/components/ui/BottleIllustration";
import { formatPaise } from "@/lib/money";
import type { ProductCardData } from "@/lib/catalog";

const FORMAT_LABELS: Record<string, string> = {
  oil: "Hair oil",
  shampoo: "Cleanser",
  serum: "Serum",
  "scalp-treatment": "Scalp treatment",
  "hair-mask": "Masque",
};

/**
 * Accent colors per product format — used for the bottle illustration cap
 * and label stripe when no real product photo exists.
 */
const FORMAT_ACCENTS: Record<string, string> = {
  oil: "#4A3E31",
  shampoo: "#8C7A62",
  serum: "#B69A68",
  "scalp-treatment": "#6B5A45",
  "hair-mask": "#3E342A",
};

export function ProductCard({
  product,
  priority = false,
}: {
  product: ProductCardData;
  /** True for above-the-fold grid slots — eager-loads the image (LCP). */
  priority?: boolean;
}) {
  const { addItem, pending } = useCart();
  const [quickView, setQuickView] = useState(false);
  const multiVariant = product.variantCount > 1;
  const accent = FORMAT_ACCENTS[product.format] ?? "#302820";

  return (
    <article className="group relative flex h-full flex-col transition-transform duration-700 ease-[cubic-bezier(.16,.84,.44,1)] hover:-translate-y-1">
      {/* ── Image / Bottle illustration ─────────────────────────────────── */}
      <div className="relative aspect-[4/5] overflow-hidden rounded-[2px] bg-gradient-to-b from-oj-pearl to-[#EFE7DA] ring-1 ring-oj-taupe/25 transition-shadow duration-700 group-hover:shadow-[0_28px_50px_-32px_rgba(48,40,32,0.35)]">
        {/* Subtle radial vignette */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[1]"
          style={{
            background:
              "radial-gradient(120% 80% at 50% 125%, rgba(48,40,32,0.08), transparent 60%)",
          }}
        />

        {product.image ? (
          /* Real photo */
          <Link href={`/products/${product.slug}`} className="absolute inset-0 z-[2]">
            <Image
              src={product.image.url}
              alt={product.image.alt}
              fill
              priority={priority}
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              className="object-cover transition-transform duration-[1200ms] ease-[cubic-bezier(.16,.84,.44,1)] group-hover:scale-[1.04]"
            />
          </Link>
        ) : (
          /* CSS bottle illustration fallback */
          <div className="absolute inset-0 z-[2] flex items-end justify-center pb-[9%]">
            <BottleIllustration
              accent={accent}
              nameDisplay={product.name.split(" ")[0] ?? product.name}
              subtitleDisplay={FORMAT_LABELS[product.format] ?? product.format}
              size="sm"
            />
          </div>
        )}

        {/* Quick-view eye — appears on hover */}
        <button
          type="button"
          onClick={() => setQuickView(true)}
          aria-label={`Quick view ${product.name}`}
          className="ojEye absolute left-3 top-3 z-[4] flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-oj-forest opacity-0 shadow-sm backdrop-blur-md transition-all duration-500 hover:bg-oj-forest hover:text-oj-cream focus-visible:opacity-100 group-hover:opacity-100"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4">
            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
            <circle cx="12" cy="12" r="2.6" />
          </svg>
        </button>

        {/* Wishlist */}
        <div className="absolute right-3 top-3 z-[4]">
          <WishlistButton slug={product.slug} />
        </div>

        {/* Clickable overlay for image area when no image */}
        {!product.image ? (
          <Link href={`/products/${product.slug}`} className="absolute inset-0 z-[3]" aria-hidden="true" tabIndex={-1} />
        ) : null}

        {/* Quick-add on hover */}
        <button
          type="button"
          disabled={pending || (!multiVariant && !product.defaultVariantAvailable)}
          onClick={() => {
            if (multiVariant) return; // navigate to PDP
            if (product.defaultSku) addItem(product.slug, product.defaultSku, 1);
          }}
          className="ojQuickAdd absolute inset-x-3 bottom-3 z-[4] translate-y-2 whitespace-nowrap rounded-[2px] border-none bg-oj-forest/95 px-6 py-3 font-body text-[10.5px] font-600 uppercase tracking-[0.26em] text-oj-cream opacity-0 backdrop-blur-sm transition-all duration-500 ease-[cubic-bezier(.16,.84,.44,1)] hover:bg-oj-forest-deep focus-visible:translate-y-0 focus-visible:opacity-100 group-hover:translate-y-0 group-hover:opacity-100 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {multiVariant ? "Choose size" : "Quick Add"}
        </button>
      </div>

      {/* ── Text info ───────────────────────────────────────────────────── */}
      <Link href={`/products/${product.slug}`} className="flex flex-1 flex-col pt-5 text-center">
        <p className="mb-2 font-body text-[10px] font-600 uppercase tracking-[0.3em] text-oj-gold-text">
          {FORMAT_LABELS[product.format] ?? product.format}
        </p>
        <h3 className="mb-1.5 flex-1 font-display text-[19px] font-500 leading-snug text-oj-forest transition-colors duration-500 group-hover:text-oj-gold-text sm:text-[21px]">
          {product.name}
        </h3>
        <RatingStars rating={product.ratingAvg} count={product.ratingCount} />
        <div className="mt-2.5 flex items-center justify-center gap-2.5">
          <span className="font-body text-[14px] font-500 tracking-[0.04em] text-oj-ink">
            {multiVariant ? "From " : ""}
            {formatPaise(product.minPricePaise)}
          </span>
          {product.compareAtPricePaise && product.compareAtPricePaise > product.minPricePaise ? (
            <span className="font-body text-[12.5px] tracking-[0.04em] text-oj-muted line-through">
              {formatPaise(product.compareAtPricePaise)}
            </span>
          ) : null}
        </div>
      </Link>

      {/* Quick view modal */}
      {quickView ? (
        <QuickViewModal
          product={{
            slug: product.slug,
            name: product.name,
            format: product.format,
            shortDescription: product.shortDescription,
            image: product.image,
            ratingAvg: product.ratingAvg,
            ratingCount: product.ratingCount,
            variants: product.variants,
          }}
          onClose={() => setQuickView(false)}
        />
      ) : null}
    </article>
  );
}
