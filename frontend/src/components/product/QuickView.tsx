"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useCart } from "@/components/cart/CartProvider";
import { RatingStars } from "@/components/product/RatingStars";
import { CloseIcon } from "@/components/ui/Icons";
import { formatPaise } from "@/lib/money";

/**
 * Quick-view modal with backdrop blur (CLAUDE.md §2 + §3.2): variant pick and
 * add-to-cart without leaving the grid. Data comes from the card API so the
 * modal opens instantly with what the grid already knows.
 */

interface QuickViewData {
  slug: string;
  name: string;
  format: string;
  shortDescription: string;
  image: { url: string; alt: string } | null;
  ratingAvg: number;
  ratingCount: number;
  variants: { sku: string; label: string; pricePaise: number; available: boolean }[];
}

export function QuickViewModal({
  product,
  onClose,
}: {
  product: QuickViewData;
  onClose: () => void;
}) {
  const { addItem, pending } = useCart();
  const reducedMotion = useReducedMotion();
  const firstAvailable = product.variants.find((v) => v.available) ?? product.variants[0];
  const [sku, setSku] = useState(firstAvailable?.sku ?? "");
  const selected = product.variants.find((v) => v.sku === sku) ?? firstAvailable;

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <AnimatePresence>
      <motion.div
        key="qv-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.3 }}
        className="fixed inset-0 z-[80] flex items-center justify-center bg-oj-forest-deep/45 p-4 backdrop-blur-md"
        onClick={onClose}
      >
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={`Quick view: ${product.name}`}
          initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 0.84, 0.44, 1] }}
          className="grid w-full max-w-3xl gap-0 overflow-hidden rounded-[2px] bg-oj-cream shadow-[0_40px_90px_-30px_rgba(35,29,23,0.55)] sm:grid-cols-2"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="relative hidden aspect-[4/5] bg-gradient-to-b from-oj-pearl to-oj-sand/60 sm:block">
            {product.image ? (
              <Image src={product.image.url} alt={product.image.alt} fill sizes="320px" className="object-cover" />
            ) : null}
          </div>
          <div className="flex flex-col gap-5 p-8 sm:p-10">
            <div className="flex items-start justify-between gap-4">
              <p className="font-body text-[10px] font-600 uppercase tracking-[0.32em] text-oj-gold-text">
                Quick view
              </p>
              <button type="button" aria-label="Close quick view" onClick={onClose} className="text-oj-forest transition-colors duration-300 hover:text-oj-gold-text">
                <CloseIcon />
              </button>
            </div>
            <h2 className="font-display text-[30px] font-400 leading-tight text-oj-forest">{product.name}</h2>
            <RatingStars rating={product.ratingAvg} count={product.ratingCount} />
            <p className="font-body text-[14px] font-300 leading-[1.8] text-oj-ink/75 line-clamp-3">
              {product.shortDescription}
            </p>

            {product.variants.length > 1 ? (
              <div className="flex flex-wrap gap-2">
                {product.variants.map((v) => (
                  <button
                    key={v.sku}
                    type="button"
                    aria-pressed={v.sku === sku}
                    disabled={!v.available}
                    onClick={() => setSku(v.sku)}
                    className={`rounded-[2px] border px-4 py-2.5 font-body text-[12px] tracking-[0.04em] transition-colors duration-300 ${
                      v.sku === sku
                        ? "border-oj-forest bg-oj-forest font-600 text-oj-cream"
                        : v.available
                          ? "border-oj-taupe/60 bg-white text-oj-ink/80 hover:border-oj-forest"
                          : "cursor-not-allowed border-oj-taupe/30 text-oj-ink/35 line-through"
                    }`}
                  >
                    {v.label}
                  </button>
                ))}
              </div>
            ) : null}

            {selected ? (
              <p className="font-display text-[26px] font-400 text-oj-forest">{formatPaise(selected.pricePaise)}</p>
            ) : null}

            <div className="mt-auto flex flex-col gap-3">
              <button
                type="button"
                disabled={pending || !selected?.available}
                onClick={async () => {
                  if (selected) {
                    const ok = await addItem(product.slug, selected.sku, 1);
                    if (ok) onClose();
                  }
                }}
                className="oj-wipe rounded-[2px] border border-oj-forest bg-oj-forest px-8 py-4 font-body text-[11px] font-600 uppercase tracking-[0.28em] text-oj-cream disabled:cursor-not-allowed disabled:opacity-50"
              >
                {pending ? "Adding…" : selected?.available ? "Add to cart" : "Sold out"}
              </button>
              <Link
                href={`/products/${product.slug}`}
                className="text-center font-body text-[10.5px] font-600 uppercase tracking-[0.26em] text-oj-forest underline-offset-[6px] transition-colors duration-300 hover:text-oj-gold-text hover:underline"
              >
                Full details →
              </Link>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
