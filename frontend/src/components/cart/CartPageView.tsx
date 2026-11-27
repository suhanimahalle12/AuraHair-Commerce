"use client";

import Link from "next/link";
import { useCart } from "@/components/cart/CartProvider";
import { CartLine } from "@/components/cart/CartLines";
import { FreeShippingBar } from "@/components/cart/FreeShippingBar";
import { ProductCard } from "@/components/product/ProductCard";
import { formatPaise } from "@/lib/money";
import type { ProductCardData } from "@/lib/catalog";

export function CartPageView({ upsell }: { upsell: ProductCardData[] }) {
  const { cart } = useCart();

  if (!cart) {
    return (
      <div className="py-32 text-center font-body text-sm text-oj-muted" aria-busy="true">
        Setting the table…
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="flex flex-col items-center gap-5 py-32 text-center">
        <h1 className="font-display text-[clamp(36px,5vw,56px)] font-400 italic leading-tight text-oj-forest">Your cart is quiet.</h1>
        <p className="font-body text-sm font-300 text-oj-muted">
          A ritual begins with a single formula.
        </p>
        <Link
          href="/shop"
          className="mt-4 oj-wipe rounded-[2px] border border-oj-forest bg-oj-forest px-8 py-4 text-center font-body text-[11px] font-600 uppercase tracking-[0.28em] text-oj-cream"
        >
          Explore the shop
        </Link>
      </div>
    );
  }

  const inCart = new Set(cart.items.map((i) => i.productId));
  const suggestions = upsell.filter((p) => !inCart.has(p.id)).slice(0, 3);

  return (
    <div className="flex flex-col gap-24">
      <div className="grid gap-12 lg:grid-cols-3 lg:gap-16">
        <div className="lg:col-span-2">
          <h1 className="mb-8 font-display text-[clamp(36px,5vw,56px)] font-400 leading-none text-oj-forest">Your ritual</h1>
          <FreeShippingBar cart={cart} />
          <div className="mt-6 border-t border-oj-taupe/40">
            {cart.items.map((item) => (
              <CartLine key={item.variantSku} item={item} />
            ))}
          </div>
        </div>

        <aside aria-label="Order summary" className="h-fit rounded-[2px] border border-oj-taupe/40 bg-white p-8 sm:p-10 lg:sticky lg:top-28">
          <h2 className="font-display text-[28px] font-400 leading-none text-oj-forest">Summary</h2>
          <dl className="mt-8 flex flex-col gap-4 font-body text-sm text-oj-ink">
            <div className="flex justify-between">
              <dt>Subtotal</dt>
              <dd>{formatPaise(cart.subtotalPaise)}</dd>
            </div>
            <div className="flex justify-between text-oj-muted">
              <dt>Shipping</dt>
              <dd>{cart.remainingForFreeShippingPaise === 0 && cart.freeShippingThresholdPaise > 0 ? "Complimentary" : "At checkout"}</dd>
            </div>
            <div className="flex justify-between text-oj-muted">
              <dt>Taxes</dt>
              <dd>At checkout</dd>
            </div>
          </dl>
          <div className="mt-8 flex items-baseline justify-between border-t border-oj-taupe/40 pt-6">
            <span className="font-body text-[10.5px] font-600 uppercase tracking-[0.28em] text-oj-forest">
              Total today
            </span>
            <span className="font-display text-[30px] leading-none text-oj-forest">
              {formatPaise(cart.subtotalPaise)}
            </span>
          </div>
          <p className="mt-5 font-body text-xs font-300 leading-relaxed text-oj-muted">
            Promo codes and loyalty points are applied at checkout.
          </p>
          <Link
            href="/checkout"
            className="mt-8 block w-full oj-wipe rounded-[2px] border border-oj-forest bg-oj-forest px-8 py-4 text-center font-body text-[11px] font-600 uppercase tracking-[0.28em] text-oj-cream"
          >
            Checkout
          </Link>
          <p className="mt-3 text-center font-body text-[11px] tracking-[0.04em] text-oj-muted">
            UPI, cards, netbanking and cash on delivery.
          </p>
        </aside>
      </div>

      {suggestions.length > 0 ? (
        <section aria-labelledby="upsell-heading" className="border-t border-oj-taupe/40 pt-16">
          <h2 id="upsell-heading" className="mb-10 font-display text-[clamp(28px,3.5vw,40px)] font-400 text-oj-forest">
            Completes the ritual
          </h2>
          <div className="grid grid-cols-2 gap-x-5 gap-y-12 sm:gap-x-8 md:grid-cols-3">
            {suggestions.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
