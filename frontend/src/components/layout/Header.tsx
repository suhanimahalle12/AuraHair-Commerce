"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useCart } from "@/components/cart/CartProvider";
import { BagIcon, CloseIcon, HeartIcon, MenuIcon, SearchIcon, UserIcon } from "@/components/ui/Icons";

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
      className={`relative p-1 text-oj-forest transition-all duration-300 hover:text-oj-gold ${
        pulsing ? "scale-125" : "scale-100"
      }`}
    >
      <BagIcon />
      {count > 0 ? (
        <span className="absolute -right-1.5 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-oj-gold px-1 font-body text-[9px] font-700 text-white">
          {count}
        </span>
      ) : null}
    </button>
  );
}

export function Header() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const reducedMotion = useReducedMotion();

  useEffect(() => setMenuOpen(false), [pathname]);

  return (
    <header className="sticky top-0 z-[60] border-b border-oj-forest/10 bg-oj-cream/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-4 py-4 sm:px-6">
        <button
          type="button"
          aria-label="Open menu"
          onClick={() => setMenuOpen(true)}
          className="p-1 text-oj-forest lg:hidden"
        >
          <MenuIcon />
        </button>

        <Link
          href="/"
          className="font-display text-2xl font-500 uppercase tracking-[0.34em] text-oj-forest"
        >
          Ojas
        </Link>

        <nav aria-label="Primary" className="hidden lg:block">
          <ul className="flex items-center gap-8">
            {NAV.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={`group relative font-body text-[11px] font-600 uppercase tracking-[0.22em] transition-colors duration-300 ${
                      active ? "text-oj-gold" : "text-oj-forest hover:text-oj-gold"
                    }`}
                  >
                    {item.label}
                    <span
                      className={`absolute -bottom-1.5 left-0 h-px bg-oj-gold transition-all duration-500 ${
                        active ? "w-full" : "w-0 group-hover:w-full"
                      }`}
                    />
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex items-center gap-4 sm:gap-5">
          <Link href="/search" aria-label="Search" className="hidden p-1 text-oj-forest transition-colors hover:text-oj-gold sm:block">
            <SearchIcon />
          </Link>
          <Link href="/account" aria-label="Account" className="hidden p-1 text-oj-forest transition-colors hover:text-oj-gold sm:block">
            <UserIcon />
          </Link>
          <Link href="/wishlist" aria-label="Wishlist" className="hidden p-1 text-oj-forest transition-colors hover:text-oj-gold sm:block">
            <HeartIcon />
          </Link>
          <CartButton />
        </div>
      </div>

      <AnimatePresence>
        {menuOpen ? (
          <motion.div
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            className="fixed inset-0 z-[75] flex flex-col bg-oj-forest-deep px-8 py-6 lg:hidden"
          >
            <div className="flex items-center justify-between">
              <span className="font-display text-2xl font-500 uppercase tracking-[0.34em] text-oj-sand">
                Ojas
              </span>
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setMenuOpen(false)}
                className="p-1 text-oj-sand"
              >
                <CloseIcon />
              </button>
            </div>
            <nav aria-label="Mobile" className="mt-14">
              <ul className="flex flex-col gap-7">
                {NAV.map((item, i) => (
                  <motion.li
                    key={item.href}
                    initial={reducedMotion ? false : { opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.08 * i, duration: 0.5, ease: [0.16, 0.84, 0.44, 1] }}
                  >
                    <Link
                      href={item.href}
                      className="font-display text-3xl font-500 text-oj-sand transition-colors hover:text-oj-gold-light"
                    >
                      {item.label}
                    </Link>
                  </motion.li>
                ))}
              </ul>
            </nav>
            <div className="mt-auto flex gap-8 border-t border-oj-sand/15 pt-6">
              <Link href="/account" className="font-body text-[11px] font-600 uppercase tracking-[0.22em] text-oj-sand/80">
                Account
              </Link>
              <Link href="/wishlist" className="font-body text-[11px] font-600 uppercase tracking-[0.22em] text-oj-sand/80">
                Wishlist
              </Link>
              <Link href="/search" className="font-body text-[11px] font-600 uppercase tracking-[0.22em] text-oj-sand/80">
                Search
              </Link>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
