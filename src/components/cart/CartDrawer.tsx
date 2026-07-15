"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useCart } from "@/components/cart/CartProvider";
import { CartLine } from "@/components/cart/CartLines";
import { FreeShippingBar } from "@/components/cart/FreeShippingBar";
import { CloseIcon } from "@/components/ui/Icons";
import { formatPaise } from "@/lib/money";

export function CartDrawer() {
  const { cart, drawerOpen, setDrawerOpen } = useCart();
  const reducedMotion = useReducedMotion();

  return (
    <AnimatePresence>
      {drawerOpen ? (
        <>
          <motion.button
            type="button"
            aria-label="Close cart"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 z-[70] bg-oj-forest-deep/40 backdrop-blur-[2px]"
          />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Shopping cart"
            initial={reducedMotion ? { opacity: 0 } : { x: "100%" }}
            animate={reducedMotion ? { opacity: 1 } : { x: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { x: "100%" }}
            transition={{ duration: 0.5, ease: [0.16, 0.84, 0.44, 1] }}
            className="fixed right-0 top-0 z-[80] flex h-full w-full max-w-md flex-col bg-oj-cream shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-oj-forest/10 px-6 py-5">
              <h2 className="font-display text-xl font-500 text-oj-forest">Your ritual</h2>
              <button
                type="button"
                aria-label="Close cart"
                onClick={() => setDrawerOpen(false)}
                className="text-oj-forest transition-colors hover:text-oj-gold"
              >
                <CloseIcon />
              </button>
            </div>

            {cart && cart.items.length > 0 ? (
              <>
                <div className="border-b border-oj-forest/10 px-6 py-4">
                  <FreeShippingBar cart={cart} />
                </div>
                <div className="flex-1 overflow-y-auto px-6">
                  {cart.items.map((item) => (
                    <CartLine key={item.variantSku} item={item} compact />
                  ))}
                </div>
                <div className="border-t border-oj-forest/10 px-6 py-5">
                  <div className="mb-4 flex items-center justify-between">
                    <span className="font-body text-[11px] font-600 uppercase tracking-[0.22em] text-oj-forest/70">
                      Subtotal
                    </span>
                    <span className="font-display text-xl text-oj-forest">
                      {formatPaise(cart.subtotalPaise)}
                    </span>
                  </div>
                  <p className="mb-4 font-body text-xs text-oj-ink/75">
                    Shipping and taxes are settled at checkout.
                  </p>
                  <Link
                    href="/cart"
                    onClick={() => setDrawerOpen(false)}
                    className="block border border-oj-forest bg-oj-forest px-6 py-3.5 text-center font-body text-[12px] font-600 uppercase tracking-[0.22em] text-oj-sand transition-colors duration-500 hover:bg-oj-forest-deep"
                  >
                    Review cart
                  </Link>
                </div>
              </>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
                <p className="font-display text-2xl text-oj-forest">Your cart is quiet.</p>
                <p className="font-body text-sm font-300 text-oj-ink/75">
                  A ritual begins with a single formula.
                </p>
                <Link
                  href="/shop"
                  onClick={() => setDrawerOpen(false)}
                  className="mt-2 border border-oj-forest px-6 py-3 font-body text-[11px] font-600 uppercase tracking-[0.22em] text-oj-forest transition-colors hover:border-oj-gold hover:text-oj-gold"
                >
                  Explore the shop
                </Link>
              </div>
            )}
          </motion.aside>
        </>
      ) : null}
    </AnimatePresence>
  );
}
