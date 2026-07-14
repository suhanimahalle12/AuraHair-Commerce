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
      <div className="py-24 text-center font-body text-sm text-oj-ink/60" aria-busy="true">
        Setting the table…
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="flex flex-col items-center gap-5 py-24 text-center">
        <h1 className="font-display text-4xl font-500 text-oj-forest">Your cart is quiet.</h1>
        <p className="font-body text-sm font-300 text-oj-ink/60">
          A ritual begins with a single formula.
        </p>
        <Link
          href="/shop"
          className="mt-2 border border-oj-forest bg-oj-forest px-8 py-3.5 font-body text-[11px] font-600 uppercase tracking-[0.28em] text-oj-sand transition-colors duration-500 hover:bg-oj-forest-deep"
        >
          Explore the shop
        </Link>
      </div>
    );
  }

  const inCart = new Set(cart.items.map((i) => i.productId));
  const suggestions = upsell.filter((p) => !inCart.has(p.id)).slice(0, 3);

  return (
    <div className="flex flex-col gap-16">
      <div className="grid gap-12 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <h1 className="mb-6 font-display text-4xl font-500 text-oj-forest">Your ritual</h1>
          <FreeShippingBar cart={cart} />
          <div className="mt-4">
            {cart.items.map((item) => (
              <CartLine key={item.variantSku} item={item} />
            ))}
          </div>
        </div>

        <aside aria-label="Order summary" className="h-fit border border-oj-forest/15 bg-white/40 p-8 lg:sticky lg:top-28">
          <h2 className="font-display text-2xl font-500 text-oj-forest">Summary</h2>
          <dl className="mt-6 flex flex-col gap-3 font-body text-sm text-oj-ink/80">
            <div className="flex justify-between">
              <dt>Subtotal</dt>
              <dd>{formatPaise(cart.subtotalPaise)}</dd>
            </div>
            <div className="flex justify-between text-oj-ink/50">
              <dt>Shipping</dt>
              <dd>{cart.remainingForFreeShippingPaise === 0 && cart.freeShippingThresholdPaise > 0 ? "Complimentary" : "At checkout"}</dd>
            </div>
            <div className="flex justify-between text-oj-ink/50">
              <dt>Taxes</dt>
              <dd>At checkout</dd>
            </div>
          </dl>
          <div className="mt-6 flex justify-between border-t border-oj-forest/10 pt-4">
            <span className="font-body text-[11px] font-700 uppercase tracking-[0.22em] text-oj-forest">
              Total today
            </span>
            <span className="font-display text-2xl text-oj-forest">
              {formatPaise(cart.subtotalPaise)}
            </span>
          </div>
          <p className="mt-4 font-body text-xs font-300 text-oj-ink/50">
            Promo codes and loyalty points are applied at checkout.
          </p>
          <button
            type="button"
            disabled
            aria-disabled="true"
            className="mt-6 w-full cursor-not-allowed border border-oj-forest/30 bg-oj-forest/20 px-6 py-3.5 font-body text-[12px] font-600 uppercase tracking-[0.22em] text-oj-forest/50"
          >
            Checkout — opening soon
          </button>
          <p className="mt-2 text-center font-body text-[11px] text-oj-ink/45">
            Secure checkout arrives with the next release of the atelier.
          </p>
        </aside>
      </div>

      {suggestions.length > 0 ? (
        <section aria-labelledby="upsell-heading" className="border-t border-oj-forest/10 pt-12">
          <h2 id="upsell-heading" className="mb-8 font-display text-2xl font-500 text-oj-forest">
            Completes the ritual
          </h2>
          <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-3">
            {suggestions.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
