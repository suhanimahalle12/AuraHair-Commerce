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
            className="fixed inset-0 z-[70] bg-oj-forest-deep/35 backdrop-blur-[3px]"
          />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Shopping cart"
            initial={reducedMotion ? { opacity: 0 } : { x: "100%" }}
            animate={reducedMotion ? { opacity: 1 } : { x: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { x: "100%" }}
            transition={{ duration: 0.5, ease: [0.16, 0.84, 0.44, 1] }}
            className="fixed right-0 top-0 z-[80] flex h-full w-full max-w-[440px] flex-col bg-white shadow-[-24px_0_60px_-30px_rgba(35,29,23,0.35)]"
          >
            <div className="flex items-center justify-between border-b border-oj-taupe/40 px-7 py-6">
              <h2 className="font-display text-[26px] font-400 leading-none text-oj-forest">Your ritual</h2>
              <button
                type="button"
                aria-label="Close cart"
                onClick={() => setDrawerOpen(false)}
                className="text-oj-forest transition-[color,transform] duration-300 hover:rotate-90 hover:text-oj-gold-text"
              >
                <CloseIcon />
              </button>
            </div>

            {cart && cart.items.length > 0 ? (
              <>
                <div className="border-b border-oj-taupe/40 bg-oj-pearl px-7 py-5">
                  <FreeShippingBar cart={cart} />
                </div>
                <div className="flex-1 overflow-y-auto px-7">
                  {cart.items.map((item) => (
                    <CartLine key={item.variantSku} item={item} compact />
                  ))}
                </div>
                <div className="border-t border-oj-taupe/40 bg-oj-pearl px-7 py-6">
                  <div className="mb-4 flex items-center justify-between">
                    <span className="font-body text-[10.5px] font-600 uppercase tracking-[0.28em] text-oj-muted">
                      Subtotal
                    </span>
                    <span className="font-display text-[26px] leading-none text-oj-forest">
                      {formatPaise(cart.subtotalPaise)}
                    </span>
                  </div>
                  <p className="mb-5 font-body text-xs font-300 text-oj-muted">
                    Shipping and taxes are settled at checkout.
                  </p>
                  <Link
                    href="/cart"
                    onClick={() => setDrawerOpen(false)}
                    className="block oj-wipe rounded-[2px] border border-oj-forest bg-oj-forest px-8 py-4 text-center font-body text-[11px] font-600 uppercase tracking-[0.28em] text-oj-cream"
                  >
                    Review cart
                  </Link>
                </div>
              </>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center gap-4 px-8 text-center">
                <p className="font-display text-[30px] font-400 italic text-oj-forest">Your cart is quiet.</p>
                <p className="font-body text-sm font-300 text-oj-muted">
                  A ritual begins with a single formula.
                </p>
                <Link
                  href="/shop"
                  onClick={() => setDrawerOpen(false)}
                  className="mt-4 rounded-[2px] border border-oj-forest/25 px-8 py-3.5 font-body text-[11px] font-600 uppercase tracking-[0.28em] text-oj-forest transition-colors duration-500 hover:border-oj-forest hover:bg-oj-forest hover:text-oj-cream"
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
