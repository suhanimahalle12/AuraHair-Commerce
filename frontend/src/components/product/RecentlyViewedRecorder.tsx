"use client";

import { useEffect } from "react";

export const RECENTLY_VIEWED_KEY = "ojas-recently-viewed";
const MAX_ENTRIES = 12;

/** Drop-in on the PDP: records the visit into localStorage (newest first). */
export function RecentlyViewedRecorder({ slug }: { slug: string }) {
  useEffect(() => {
    try {
      const raw = localStorage.getItem(RECENTLY_VIEWED_KEY);
      const parsed = raw ? (JSON.parse(raw) as unknown) : [];
      const list = Array.isArray(parsed)
        ? parsed.filter((s): s is string => typeof s === "string")
        : [];
      const next = [slug, ...list.filter((s) => s !== slug)].slice(0, MAX_ENTRIES);
      localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(next));
    } catch {
      // Storage unavailable — recently-viewed simply stays empty.
    }
  }, [slug]);

  return null;
}
