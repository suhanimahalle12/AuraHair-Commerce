"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useCart } from "@/components/cart/CartProvider";
import { useWishlist } from "@/components/wishlist/WishlistProvider";
import { BagIcon, CloseIcon, HeartIcon, MenuIcon, SearchIcon, UserIcon } from "@/components/ui/Icons";

/**
 * Sticky header per the reference UI (OJAS Storefront.dc.html): primary nav on
 * the left, the OJAS wordmark + "Ayurvedic Atelier" tagline centred, utility
 * icons (search / account / wishlist-with-count / cart-with-count) on the
 * right, and a full-screen cream mobile menu with serif links.
 */

const NAV = [
  { label: "Shop", href: "/shop" },
  { label: "Collections", href: "/collections" },
  { label: "Concerns", href: "/concerns" },
  { label: "Ingredients", href: "/ingredients" },
  { label: "The Ritual", href: "/ritual" },
  { label: "Journal", href: "/journal" },
];

function CartButton() {
  const { cart, bump, setDrawerOpen } = useCart();
  const [pulsing, setPulsing] = useState(false);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (bump === 0 || reducedMotion) return;
    setPulsing(true);
    const id = setTimeout(() => setPulsing(false), 600);
    return () => clearTimeout(id);
  }, [bump, reducedMotion]);

  const count = cart?.itemCount ?? 0;

  return (
    <button
      type="button"
      aria-label={`Open cart, ${count} item${count === 1 ? "" : "s"}`}
      onClick={() => setDrawerOpen(true)}
      className={`relative p-1 text-oj-sand transition-all duration-300 hover:text-oj-gold-light ${
        pulsing ? "scale-125" : "scale-100"
      }`}
    >
      <BagIcon />
      {count > 0 ? (
        <span className="absolute -right-1.5 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-oj-gold-light px-1 font-body text-[9px] font-700 text-oj-forest-deep">
          {count}
        </span>
      ) : null}
    </button>
  );
}

function WishlistButton() {
  const { slugs } = useWishlist();
  const count = slugs.size;

  return (
    <Link
      href="/wishlist"
      aria-label={`Wishlist, ${count} item${count === 1 ? "" : "s"}`}
      className="relative p-1 text-oj-sand transition-colors duration-300 hover:text-oj-gold-light"
    >
      <HeartIcon />
      {count > 0 ? (
        <span className="absolute -right-1.5 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-oj-sand px-1 font-body text-[9px] font-700 text-oj-forest-deep">
          {count}
        </span>
      ) : null}
    </Link>
  );
}

export function Header() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const reducedMotion = useReducedMotion();

  useEffect(() => setMenuOpen(false), [pathname]);
  useEffect(() => setMounted(true), []);

  return (
    <>
      <header className="sticky top-0 z-[60] border-b border-oj-gold-light/15 bg-oj-forest-deep/95 backdrop-blur-md">
      <div className="mx-auto flex h-[72px] max-w-7xl px-6 sm:px-8 lg:px-12 items-center justify-between gap-6 lg:h-[84px]">
        {/* Left: primary nav (desktop) */}
        <nav aria-label="Primary" className="hidden flex-1 lg:block">
          <ul className="flex items-center gap-5 whitespace-nowrap xl:gap-9">
            {NAV.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={`group relative font-body text-[11px] font-500 uppercase tracking-[0.14em] xl:text-[11.5px] xl:tracking-[0.2em] transition-colors duration-300 ${
                      active ? "text-oj-gold-light" : "text-oj-sand/85 hover:text-oj-gold-light"
                    }`}
                  >
                    {item.label}
                    <span
                      className={`absolute -bottom-2 left-0 h-px bg-oj-gold-light transition-all duration-500 ease-[cubic-bezier(.16,.84,.44,1)] ${
                        active ? "w-full" : "w-0 group-hover:w-full"
                      }`}
                    />
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Mobile: burger on the left so the logo stays centred */}
        <button
          type="button"
          aria-label="Open menu"
          onClick={() => setMenuOpen(true)}
          className="flex-1 p-1 text-left text-oj-sand transition-colors hover:text-oj-gold-light lg:hidden"
        >
          <MenuIcon />
        </button>

        {/* Centre: wordmark + tagline */}
        <Link href="/" className="shrink-0 text-center">
          <span className="block pl-[0.34em] font-display text-[24px] font-500 uppercase leading-none tracking-[0.34em] text-oj-cream sm:text-[28px]">
            Ojas
          </span>
          <span className="mt-1.5 block pl-[0.42em] font-body text-[8px] font-500 uppercase tracking-[0.42em] text-oj-gold-light">
            Ayurvedic Atelier
          </span>
        </Link>

        {/* Right: utility icons */}
        <div className="flex flex-1 items-center justify-end gap-4 sm:gap-6">
          <Link href="/search" aria-label="Search" className="hidden p-1 text-oj-sand transition-colors duration-300 hover:text-oj-gold-light lg:block">
            <SearchIcon />
          </Link>
          <Link href="/account" aria-label="Account" className="hidden p-1 text-oj-sand transition-colors duration-300 hover:text-oj-gold-light lg:block">
            <UserIcon />
          </Link>
          <WishlistButton />
          <CartButton />
        </div>
      </div>
      </header>

      {/* Portalled to document.body: the header's backdrop-blur creates a CSS
          containing block for `position: fixed` descendants, which would clip
          this full-screen overlay to the header's own (72px) box instead of
          the viewport if rendered inline. */}
      {mounted
        ? createPortal(
            <AnimatePresence>
              {menuOpen ? (
                <motion.div
                  initial={reducedMotion ? { opacity: 0 } : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.3 }}
                  className="oj-storefront fixed inset-0 z-[75] flex flex-col bg-oj-cream p-6 lg:hidden"
                >
                  <div className="mb-10 flex items-center justify-between">
                    <span className="pl-[0.3em] font-display text-[24px] font-500 uppercase tracking-[0.3em] text-oj-forest">
                      Ojas
                    </span>
                    <button
                      type="button"
                      aria-label="Close menu"
                      onClick={() => setMenuOpen(false)}
                      className="p-1 text-oj-forest transition-colors hover:text-oj-gold-text"
                    >
                      <CloseIcon />
                    </button>
                  </div>
                  <nav aria-label="Mobile" className="overflow-y-auto">
                    <ul className="flex flex-col">
                      {[...NAV, { label: "Account", href: "/account" }, { label: "Search", href: "/search" }].map(
                        (item, i, arr) => (
                          <motion.li
                            key={item.href}
                            initial={reducedMotion ? false : { opacity: 0, y: 14 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.06 * i, duration: 0.5, ease: [0.16, 0.84, 0.44, 1] }}
                            className={i < arr.length - 1 ? "border-b border-oj-taupe/40" : ""}
                          >
                            <Link
                              href={item.href}
                              className="block py-3.5 font-display text-[30px] font-400 tracking-[0.01em] text-oj-forest transition-colors duration-300 hover:text-oj-gold-text"
                            >
                              {item.label}
                            </Link>
                          </motion.li>
                        ),
                      )}
                    </ul>
                  </nav>
                </motion.div>
              ) : null}
            </AnimatePresence>,
            document.body,
          )
        : null}
    </>
  );
}
