"use client";

import Image from "next/image";
import Link from "next/link";
import { formatPaise } from "@/lib/money";
import { useCart } from "@/components/cart/CartProvider";
import { MinusIcon, PlusIcon } from "@/components/ui/Icons";
import type { CartViewItem } from "@/lib/cartService";

/** Shared line renderer for the drawer and the full cart page. */
export function CartLine({ item, compact = false }: { item: CartViewItem; compact?: boolean }) {
  const { updateItem, removeItem, pending } = useCart();

  return (
    <div className="flex gap-5 border-b border-oj-taupe/35 py-6 last:border-b-0">
      <Link
        href={`/products/${item.slug}`}
        className={`relative shrink-0 overflow-hidden rounded-[2px] bg-oj-sand/40 ${compact ? "h-24 w-[76px]" : "h-32 w-26"}`}
      >
        {item.image ? (
          <Image src={item.image} alt={item.imageAlt} fill sizes="96px" className="object-cover transition-transform duration-700 hover:scale-[1.04]" />
        ) : null}
      </Link>

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-start justify-between gap-3">
          <Link
            href={`/products/${item.slug}`}
            className="font-display text-[19px] font-500 leading-snug text-oj-forest transition-colors duration-300 hover:text-oj-gold-text"
          >
            {item.name}
          </Link>
          <span className="shrink-0 font-body text-sm font-500 text-oj-ink">{formatPaise(item.lineTotalPaise)}</span>
        </div>
        <p className="font-body text-[11px] uppercase tracking-[0.16em] text-oj-muted">{item.variantLabel}</p>

        <div className="mt-auto flex items-center justify-between pt-3">
          <div className="flex items-center rounded-full border border-oj-taupe/60">
            <button
              type="button"
              aria-label={`Decrease quantity of ${item.name}`}
              disabled={pending}
              onClick={() => updateItem(item.variantSku, item.quantity - 1)}
              className="px-3 py-2 text-oj-forest transition-colors hover:text-oj-gold-text disabled:opacity-40"
            >
              <MinusIcon />
            </button>
            <span aria-live="polite" className="min-w-6 text-center font-body text-xs font-500 text-oj-ink">
              {item.quantity}
            </span>
            <button
              type="button"
              aria-label={`Increase quantity of ${item.name}`}
              disabled={pending || item.quantity >= item.availableStock}
              onClick={() => updateItem(item.variantSku, item.quantity + 1)}
              className="px-3 py-2 text-oj-forest transition-colors hover:text-oj-gold-text disabled:opacity-40"
            >
              <PlusIcon />
            </button>
          </div>
          <button
            type="button"
            disabled={pending}
            onClick={() => removeItem(item.variantSku)}
            className="oj-link font-body text-[10.5px] uppercase tracking-[0.22em] text-oj-muted transition-colors hover:text-oj-forest disabled:opacity-40"
          >
            Remove
          </button>
        </div>
      </div>
    </div>
  );
}
