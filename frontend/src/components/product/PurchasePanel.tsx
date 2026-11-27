"use client";

import { useEffect, useRef, useState } from "react";
import { useCart } from "@/components/cart/CartProvider";
import { formatPaise } from "@/lib/money";
import { MinusIcon, PlusIcon } from "@/components/ui/Icons";

export interface VariantOption {
  sku: string;
  label: string;
  pricePaise: number;
  compareAtPricePaise: number | null;
  available: boolean;
  maxQuantity: number;
}

interface PurchasePanelProps {
  slug: string;
  name: string;
  variants: VariantOption[];
}

export function PurchasePanel({ slug, name, variants }: PurchasePanelProps) {
  const { addItem, pending } = useCart();
  const firstAvailable = variants.find((v) => v.available) ?? variants[0] ?? null;
  const [selectedSku, setSelectedSku] = useState(firstAvailable?.sku ?? "");
  const [quantity, setQuantity] = useState(1);
  const selected = variants.find((v) => v.sku === selectedSku) ?? firstAvailable;

  // Sticky add-to-cart appears when the main panel scrolls out of view.
  const panelRef = useRef<HTMLDivElement>(null);
  const [showSticky, setShowSticky] = useState(false);
  useEffect(() => {
    const node = panelRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => setShowSticky(entry ? !entry.isIntersecting : false),
      { threshold: 0 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  if (!selected) return null;
  const maxQty = Math.max(1, Math.min(selected.maxQuantity, 10));

  async function add() {
    if (!selected || !selected.available) return;
    await addItem(slug, selected.sku, quantity);
  }

  const addLabel = selected.available ? "Add to cart" : "Sold out";

  return (
    <>
      <div ref={panelRef} className="flex flex-col gap-7">
        <div className="flex items-baseline gap-3">
          <span className="font-display text-[34px] font-400 tracking-[0.01em] text-oj-forest">
            {formatPaise(selected.pricePaise)}
          </span>
          {selected.compareAtPricePaise && selected.compareAtPricePaise > selected.pricePaise ? (
            <span className="font-body text-sm tracking-[0.04em] text-oj-muted line-through">
              {formatPaise(selected.compareAtPricePaise)}
            </span>
          ) : null}
        </div>

        {variants.length > 1 ? (
          <fieldset>
            <legend className="mb-3.5 font-body text-[10.5px] font-600 uppercase tracking-[0.3em] text-oj-muted">
              Size
            </legend>
            <div className="flex flex-wrap gap-3">
              {variants.map((v) => {
                const active = v.sku === selected.sku;
                return (
                  <button
                    key={v.sku}
                    type="button"
                    aria-pressed={active}
                    disabled={!v.available}
                    onClick={() => {
                      setSelectedSku(v.sku);
                      setQuantity(1);
                    }}
                    className={`rounded-[2px] border px-5 py-3.5 font-body text-[12px] tracking-[0.04em] transition-colors duration-300 ${
                      active
                        ? "border-oj-forest bg-oj-forest font-600 text-oj-cream"
                        : v.available
                          ? "border-oj-taupe/60 bg-white text-oj-ink/80 hover:border-oj-forest"
                          : "cursor-not-allowed border-oj-taupe/30 text-oj-ink/35 line-through"
                    }`}
                  >
                    {v.label} · {formatPaise(v.pricePaise)}
                  </button>
                );
              })}
            </div>
          </fieldset>
        ) : (
          <p className="font-body text-[12px] tracking-[0.06em] text-oj-muted">{selected.label}</p>
        )}

        <div className="flex items-stretch gap-3 sm:gap-4">
          <div className="flex items-center rounded-[2px] border border-oj-taupe/60 bg-white">
            <button
              type="button"
              aria-label="Decrease quantity"
              disabled={quantity <= 1}
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="px-4 py-3 text-oj-forest transition-colors hover:text-oj-gold-text disabled:opacity-40"
            >
              <MinusIcon />
            </button>
            <span aria-live="polite" className="min-w-8 text-center font-body text-sm text-oj-ink">
              {quantity}
            </span>
            <button
              type="button"
              aria-label="Increase quantity"
              disabled={quantity >= maxQty}
              onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
              className="px-4 py-3 text-oj-forest transition-colors hover:text-oj-gold-text disabled:opacity-40"
            >
              <PlusIcon />
            </button>
          </div>
          <button
            type="button"
            disabled={pending || !selected.available}
            onClick={add}
            className="oj-wipe flex-1 rounded-[2px] border border-oj-forest bg-oj-forest px-8 py-4 font-body text-[11px] font-600 uppercase tracking-[0.28em] text-oj-cream disabled:cursor-not-allowed disabled:opacity-50"
          >
            {pending ? "Adding…" : addLabel}
          </button>
        </div>

        {selected.available && selected.maxQuantity <= 5 ? (
          <p className="font-body text-[12px] tracking-[0.04em] text-oj-gold-text">
            Only {selected.maxQuantity} left in this batch.
          </p>
        ) : null}
      </div>

      {/* Sticky add-to-cart (CLAUDE.md §3.3) */}
      <div
        aria-hidden={!showSticky}
        className={`fixed inset-x-0 bottom-0 z-[65] border-t border-oj-taupe/40 bg-oj-cream/95 px-4 py-3.5 shadow-[0_-12px_30px_-20px_rgba(48,40,32,0.25)] backdrop-blur-md transition-transform duration-500 ease-[cubic-bezier(.16,.84,.44,1)] sm:px-6 ${
          showSticky ? "translate-y-0" : "translate-y-full"
        }`}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="truncate font-display text-[18px] font-500 text-oj-forest">{name}</p>
            <p className="font-body text-[12px] tracking-[0.04em] text-oj-muted">
              {selected.label} · {formatPaise(selected.pricePaise)}
            </p>
          </div>
          <button
            type="button"
            disabled={pending || !selected.available}
            onClick={add}
            tabIndex={showSticky ? 0 : -1}
            className="shrink-0 rounded-[2px] border border-oj-forest bg-oj-forest px-7 py-3.5 font-body text-[10.5px] font-600 uppercase tracking-[0.28em] text-oj-cream transition-colors duration-500 hover:bg-oj-forest-deep disabled:opacity-50"
          >
            {addLabel}
          </button>
        </div>
      </div>
    </>
  );
}
