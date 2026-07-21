"use client";

import { useEffect, useState } from "react";

export function ProgressBar() {
  const [scrollPct, setScrollPct] = useState(0);

  useEffect(() => {
    function handleScroll() {
      const el = document.documentElement;
      const scrollTotal = el.scrollHeight - el.clientHeight;
      if (scrollTotal <= 0) return;
      setScrollPct(Math.min(100, (el.scrollTop / scrollTotal) * 100));
    }
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div
      className="fixed left-0 top-[65px] z-[55] h-0.5 bg-oj-gold-light transition-all duration-75"
      style={{ width: `${scrollPct}%` }}
    />
  );
}
