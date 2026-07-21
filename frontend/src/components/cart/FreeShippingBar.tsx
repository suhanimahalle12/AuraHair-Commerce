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
    <div className="flex flex-col gap-2">
      <p className="font-body text-xs text-oj-ink/70">
        {reached
          ? "Your ritual ships complimentary."
          : `${formatPaise(cart.remainingForFreeShippingPaise)} away from complimentary shipping.`}
      </p>
      <div className="h-[3px] w-full bg-oj-forest/10" role="presentation">
        <div
          className="h-full bg-oj-gold transition-[width] duration-700 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}
