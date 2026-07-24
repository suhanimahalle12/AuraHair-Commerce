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
  oil: "#2E4034",
  shampoo: "#5C6E5A",
  serum: "#C6A667",
  "scalp-treatment": "#4A5E48",
  "hair-mask": "#3a463e",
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
  const accent = FORMAT_ACCENTS[product.format] ?? "#1F3B2E";

  return (
    <article className="group relative flex flex-col transition-transform duration-500 ease-[cubic-bezier(.16,.84,.44,1)] hover:-translate-y-2">
      {/* ── Image / Bottle illustration ─────────────────────────────────── */}
      <div className="relative aspect-[4/5] overflow-hidden rounded-xl bg-gradient-to-br from-[#FBF8F1] to-[#EDE4D2]">
        {/* Subtle radial vignette */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[1]"
          style={{
            background:
              "radial-gradient(120% 80% at 50% 125%, rgba(31,59,46,0.12), transparent 60%)",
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
              className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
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
          className="ojEye absolute left-3 top-3 z-[4] flex h-8 w-8 items-center justify-center rounded-full bg-oj-cream/80 text-oj-forest opacity-0 backdrop-blur-md transition-opacity duration-300 group-hover:opacity-100"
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
          className="ojQuickAdd absolute bottom-3 left-1/2 z-[4] -translate-x-1/2 whitespace-nowrap border-none bg-oj-forest px-6 py-2.5 font-body text-[11px] font-600 uppercase tracking-[0.14em] text-oj-sand opacity-0 transition-all duration-400 hover:bg-oj-forest-deep group-hover:opacity-100 disabled:cursor-not-allowed disabled:opacity-60 rounded-sm"
        >
          {multiVariant ? "Choose size" : "Quick Add"}
        </button>
      </div>

      {/* ── Text info ───────────────────────────────────────────────────── */}
      <Link href={`/products/${product.slug}`} className="pt-4">
        <p className="mb-1.5 font-body text-[10px] font-600 uppercase tracking-[0.16em] text-oj-gold-text">
          {FORMAT_LABELS[product.format] ?? product.format}
        </p>
        <h3 className="font-display text-[22px] leading-snug text-oj-forest transition-colors group-hover:text-oj-gold">
          {product.name}
        </h3>
        <RatingStars rating={product.ratingAvg} count={product.ratingCount} />
        <div className="mt-2 flex items-center gap-2.5">
          <span className="font-body text-[15px] font-600 text-oj-ink">
            {multiVariant ? "From " : ""}
            {formatPaise(product.minPricePaise)}
          </span>
          {product.compareAtPricePaise && product.compareAtPricePaise > product.minPricePaise ? (
            <span className="font-body text-[13px] text-oj-ink/40 line-through">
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
