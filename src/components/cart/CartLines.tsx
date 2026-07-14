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
    <div className="flex gap-4 border-b border-oj-forest/10 py-4">
      <Link
        href={`/products/${item.slug}`}
        className={`relative shrink-0 overflow-hidden bg-oj-sand/40 ${compact ? "h-20 w-16" : "h-28 w-22"}`}
      >
        {item.image ? (
          <Image src={item.image} alt={item.imageAlt} fill sizes="96px" className="object-cover" />
        ) : null}
      </Link>

      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex items-start justify-between gap-3">
          <Link
            href={`/products/${item.slug}`}
            className="font-body text-sm font-600 text-oj-forest transition-colors hover:text-oj-gold"
          >
            {item.name}
          </Link>
          <span className="font-body text-sm text-oj-ink">{formatPaise(item.lineTotalPaise)}</span>
        </div>
        <p className="font-body text-xs text-oj-ink/60">{item.variantLabel}</p>

        <div className="mt-auto flex items-center justify-between">
          <div className="flex items-center border border-oj-forest/20">
            <button
              type="button"
              aria-label={`Decrease quantity of ${item.name}`}
              disabled={pending}
              onClick={() => updateItem(item.variantSku, item.quantity - 1)}
              className="px-2.5 py-1.5 text-oj-forest transition-colors hover:text-oj-gold disabled:opacity-40"
            >
              <MinusIcon />
            </button>
            <span aria-live="polite" className="min-w-7 text-center font-body text-xs text-oj-ink">
              {item.quantity}
            </span>
            <button
              type="button"
              aria-label={`Increase quantity of ${item.name}`}
              disabled={pending || item.quantity >= item.availableStock}
              onClick={() => updateItem(item.variantSku, item.quantity + 1)}
              className="px-2.5 py-1.5 text-oj-forest transition-colors hover:text-oj-gold disabled:opacity-40"
            >
              <PlusIcon />
            </button>
          </div>
          <button
            type="button"
            disabled={pending}
            onClick={() => removeItem(item.variantSku)}
            className="font-body text-[11px] uppercase tracking-[0.18em] text-oj-ink/50 underline-offset-4 transition-colors hover:text-oj-gold hover:underline disabled:opacity-40"
          >
            Remove
          </button>
        </div>
      </div>
    </div>
  );
}
