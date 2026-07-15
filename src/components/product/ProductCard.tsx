"use client";

import Image from "next/image";
import Link from "next/link";
import { useCart } from "@/components/cart/CartProvider";
import { RatingStars } from "@/components/product/RatingStars";
import { WishlistButton } from "@/components/wishlist/WishlistButton";
import { formatPaise } from "@/lib/money";
import type { ProductCardData } from "@/lib/catalog";

const FORMAT_LABELS: Record<string, string> = {
  oil: "Hair oil",
  shampoo: "Cleanser",
  serum: "Serum",
  "scalp-treatment": "Scalp treatment",
  "hair-mask": "Masque",
};

export function ProductCard({ product }: { product: ProductCardData }) {
  const { addItem, pending } = useCart();
  const multiVariant = product.variantCount > 1;

  return (
    <article className="group relative flex flex-col">
      <Link
        href={`/products/${product.slug}`}
        className="relative block aspect-[4/5] overflow-hidden bg-oj-sand/40"
      >
        {product.image ? (
          <Image
            src={product.image.url}
            alt={product.image.alt}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
          />
        ) : null}
      </Link>
      <div className="absolute right-3 top-3">
        <WishlistButton slug={product.slug} />
      </div>

      <div className="flex flex-1 flex-col gap-1.5 pt-4">
        <p className="font-body text-[10px] font-600 uppercase tracking-[0.22em] text-oj-gold">
          {FORMAT_LABELS[product.format] ?? product.format}
        </p>
        <Link href={`/products/${product.slug}`}>
          <h3 className="font-display text-lg font-500 leading-snug text-oj-forest transition-colors group-hover:text-oj-gold">
            {product.name}
          </h3>
        </Link>
        <RatingStars rating={product.ratingAvg} count={product.ratingCount} />
        <p className="font-body text-sm text-oj-ink">
          {multiVariant ? "From " : ""}
          {formatPaise(product.minPricePaise)}
        </p>

        <div className="mt-auto pt-3">
          {multiVariant ? (
            <Link
              href={`/products/${product.slug}`}
              className="inline-block border border-oj-forest/30 px-5 py-2.5 font-body text-[10px] font-600 uppercase tracking-[0.22em] text-oj-forest transition-colors duration-300 hover:border-oj-gold hover:text-oj-gold"
            >
              Choose size
            </Link>
          ) : product.defaultSku && product.defaultVariantAvailable ? (
            <button
              type="button"
              disabled={pending}
              onClick={() => addItem(product.slug, product.defaultSku as string, 1)}
              className="inline-block border border-oj-forest/30 px-5 py-2.5 font-body text-[10px] font-600 uppercase tracking-[0.22em] text-oj-forest transition-colors duration-300 hover:border-oj-gold hover:text-oj-gold disabled:opacity-50"
            >
              Add to cart
            </button>
          ) : (
            <span className="inline-block px-1 py-2.5 font-body text-[10px] font-600 uppercase tracking-[0.22em] text-oj-ink/40">
              Sold out
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
