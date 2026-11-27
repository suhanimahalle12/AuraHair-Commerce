"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

export interface AnnouncementItem {
  message: string;
  href?: string | null;
}

/** Rotating admin-managed announcements (CLAUDE.md §3 Global). */
export function AnnouncementBar({ items }: { items: AnnouncementItem[] }) {
  const [index, setIndex] = useState(0);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (items.length <= 1 || reducedMotion) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % items.length), 5000);
    return () => clearInterval(id);
  }, [items.length, reducedMotion]);

  if (items.length === 0) return null;
  const current = items[index] ?? items[0]!;

  const content = (
    <AnimatePresence mode="wait">
      <motion.span
        key={index}
        initial={reducedMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.6 }}
        className="font-body text-[9.5px] font-400 uppercase tracking-[0.16em] sm:text-[10.5px] sm:tracking-[0.28em]"
      >
        {current.message}
      </motion.span>
    </AnimatePresence>
  );

  return (
    <div className="border-b border-oj-gold-light/10 bg-oj-forest-deep px-4 py-2.5 text-center text-oj-sand/90">
      {current.href ? (
        <Link href={current.href} className="transition-colors hover:text-oj-gold-light">
          {content}
        </Link>
      ) : (
        content
      )}
    </div>
  );
}
