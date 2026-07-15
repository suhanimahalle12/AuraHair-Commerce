"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

// CLIENT-module flag: true once any storefront page has mounted in this tab.
// Never consulted during SSR (useState initializer guards on `window`), so
// server HTML always paints at full opacity — LCP never waits for hydration.
let clientHasNavigated = false;

export default function StorefrontTemplate({ children }: { children: React.ReactNode }) {
  const reducedMotion = useReducedMotion();
  // True only for client-side navigations after the first page view.
  const [animate] = useState(() => typeof window !== "undefined" && clientHasNavigated);

  useEffect(() => {
    clientHasNavigated = true;
  }, []);

  if (reducedMotion || !animate) return <>{children}</>;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.16, 0.84, 0.44, 1] }}
    >
      {children}
    </motion.div>
  );
}
