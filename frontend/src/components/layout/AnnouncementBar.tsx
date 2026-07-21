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
        className="font-body text-[11px] font-500 uppercase tracking-[0.22em]"
      >
        {current.message}
      </motion.span>
    </AnimatePresence>
  );

  return (
    <div className="bg-oj-forest-deep px-4 py-2.5 text-center text-oj-sand">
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
