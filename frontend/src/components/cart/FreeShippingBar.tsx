"use client";

import { formatPaise } from "@/lib/money";
import type { CartView } from "@/lib/cartService";

export function FreeShippingBar({ cart }: { cart: CartView }) {
  if (cart.freeShippingThresholdPaise <= 0 || cart.items.length === 0) return null;

  const reached = cart.remainingForFreeShippingPaise === 0;
  const progress = Math.min(
    100,
    Math.round((cart.subtotalPaise / cart.freeShippingThresholdPaise) * 100),
  );

  return (
    <div className="flex flex-col gap-2.5">
      <p className="font-body text-xs font-400 tracking-[0.02em] text-oj-muted">
        {reached
          ? "Your ritual ships complimentary."
          : `${formatPaise(cart.remainingForFreeShippingPaise)} away from complimentary shipping.`}
      </p>
      <div className="h-[2px] w-full overflow-hidden rounded-full bg-oj-sand" role="presentation">
        <div
          className="h-full rounded-full bg-oj-gold transition-[width] duration-700 ease-[cubic-bezier(.16,.84,.44,1)]"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}
