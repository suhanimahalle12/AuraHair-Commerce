"use client";

import { motion, useReducedMotion } from "framer-motion";

/**
 * The house scroll-reveal (CLAUDE.md §2): fade + rise, 0.9s,
 * cubic-bezier(.16,.84,.44,1). Renders statically under
 * prefers-reduced-motion.
 */
export function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  const reducedMotion = useReducedMotion();
  // `oj-reveal` lets globals.css force these visible under reduced motion:
  // the server can't know the user's preference, so its HTML carries the
  // hidden initial state, which hydration does not patch away.
  const cls = className ? `oj-reveal ${className}` : "oj-reveal";
  if (reducedMotion) return <div className={cls}>{children}</div>;

  return (
    <motion.div
      className={cls}
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.9, delay, ease: [0.16, 0.84, 0.44, 1] }}
    >
      {children}
    </motion.div>
  );
}
