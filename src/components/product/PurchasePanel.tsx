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
      <div ref={panelRef} className="flex flex-col gap-6">
        <div className="flex items-baseline gap-3">
          <span className="font-display text-3xl text-oj-forest">
            {formatPaise(selected.pricePaise)}
          </span>
          {selected.compareAtPricePaise && selected.compareAtPricePaise > selected.pricePaise ? (
            <span className="font-body text-sm text-oj-ink/40 line-through">
              {formatPaise(selected.compareAtPricePaise)}
            </span>
          ) : null}
        </div>

        {variants.length > 1 ? (
          <fieldset>
            <legend className="mb-3 font-body text-[11px] font-700 uppercase tracking-[0.22em] text-oj-forest">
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
                    className={`border px-5 py-3 font-body text-xs transition-colors duration-300 ${
                      active
                        ? "border-oj-gold bg-oj-gold/10 font-600 text-oj-forest"
                        : v.available
                          ? "border-oj-forest/25 text-oj-ink/80 hover:border-oj-gold"
                          : "cursor-not-allowed border-oj-forest/10 text-oj-ink/30 line-through"
                    }`}
                  >
                    {v.label} · {formatPaise(v.pricePaise)}
                  </button>
                );
              })}
            </div>
          </fieldset>
        ) : (
          <p className="font-body text-xs text-oj-ink/60">{selected.label}</p>
        )}

        <div className="flex items-stretch gap-4">
          <div className="flex items-center border border-oj-forest/25">
            <button
              type="button"
              aria-label="Decrease quantity"
              disabled={quantity <= 1}
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="px-3.5 py-3 text-oj-forest transition-colors hover:text-oj-gold disabled:opacity-40"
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
              className="px-3.5 py-3 text-oj-forest transition-colors hover:text-oj-gold disabled:opacity-40"
            >
              <PlusIcon />
            </button>
          </div>
          <button
            type="button"
            disabled={pending || !selected.available}
            onClick={add}
            className="flex-1 border border-oj-forest bg-oj-forest px-8 py-3.5 font-body text-[12px] font-600 uppercase tracking-[0.22em] text-oj-sand transition-colors duration-500 hover:bg-oj-forest-deep disabled:cursor-not-allowed disabled:opacity-50"
          >
            {pending ? "Adding…" : addLabel}
          </button>
        </div>

        {selected.available && selected.maxQuantity <= 5 ? (
          <p className="font-body text-xs text-oj-gold">
            Only {selected.maxQuantity} left in this batch.
          </p>
        ) : null}
      </div>

      {/* Sticky add-to-cart (CLAUDE.md §3.3) */}
      <div
        aria-hidden={!showSticky}
        className={`fixed inset-x-0 bottom-0 z-[65] border-t border-oj-forest/15 bg-oj-cream/95 px-4 py-3 backdrop-blur-sm transition-transform duration-500 ${
          showSticky ? "translate-y-0" : "translate-y-full"
        }`}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="truncate font-body text-sm font-600 text-oj-forest">{name}</p>
            <p className="font-body text-xs text-oj-ink/60">
              {selected.label} · {formatPaise(selected.pricePaise)}
            </p>
          </div>
          <button
            type="button"
            disabled={pending || !selected.available}
            onClick={add}
            tabIndex={showSticky ? 0 : -1}
            className="shrink-0 border border-oj-forest bg-oj-forest px-6 py-3 font-body text-[11px] font-600 uppercase tracking-[0.22em] text-oj-sand transition-colors duration-500 hover:bg-oj-forest-deep disabled:opacity-50"
          >
            {addLabel}
          </button>
        </div>
      </div>
    </>
  );
}
