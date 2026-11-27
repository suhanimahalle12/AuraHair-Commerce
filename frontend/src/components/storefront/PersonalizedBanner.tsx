"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface AccountSegmentsResponse {
  user?: { name: string; email: string };
  segments: string[];
  perks: string[];
  recommendations: string[];
}

export function PersonalizedBanner() {
  const [data, setData] = useState<AccountSegmentsResponse | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    async function fetchSegments() {
      try {
        const res = await fetch("/api/account/segments");
        if (res.ok) {
          const json = await res.json();
          if (json.segments && json.segments.length > 0) {
            setData(json);
          }
        }
      } catch (err) {
        // Silent catch on unauthenticated or network error
      }
    }
    void fetchSegments();
  }, []);

  if (dismissed || !data || !data.segments || data.segments.length === 0) {
    return null;
  }

  const primaryPerk = data.perks[0];
  const hasHairFall = data.recommendations.includes("hair-fall");
  const hasDryHair = data.recommendations.includes("dry-hair");

  return (
    <div className="relative border-y border-oj-gold-light/20 bg-oj-forest px-6 py-4 text-oj-sand">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-full border border-oj-gold-light/40 text-oj-gold-light text-sm font-display">
            ✦
          </span>
          <div>
            <div className="flex items-center gap-2">
              <p className="font-display text-[17px] font-400 text-oj-cream">
                Welcome back, {data.user?.name || "Valued Member"}
              </p>
              <span className="rounded-full border border-oj-gold-light/35 px-2.5 py-0.5 font-body text-[9.5px] font-600 uppercase tracking-[0.24em] text-oj-gold-light">
                {data.segments[0]}
              </span>
            </div>
            <p className="font-body text-[12px] font-300 text-oj-sand/80 mt-0.5">
              {primaryPerk ||
                (hasHairFall
                  ? "Exclusive Hair Fall Protocol recommendations tailored for your scalp health."
                  : hasDryHair
                    ? "Deep hydration and botanical oils recommended for your hair profile."
                    : "Enjoy personalized Ayurvedic benefits tailored to your hair journey.")}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {hasHairFall ? (
            <Link
              href="/concerns/hair-fall"
              className="rounded-[2px] border border-oj-gold-light bg-oj-gold-light px-4 py-2 font-body text-[10.5px] font-600 uppercase tracking-[0.22em] text-oj-forest-deep transition-colors duration-500 hover:border-oj-sand hover:bg-oj-sand"
            >
              Hair Fall Protocol →
            </Link>
          ) : (
            <Link
              href="/shop"
              className="rounded-[2px] border border-oj-gold-light bg-oj-gold-light px-4 py-2 font-body text-[10.5px] font-600 uppercase tracking-[0.22em] text-oj-forest-deep transition-colors duration-500 hover:border-oj-sand hover:bg-oj-sand"
            >
              Explore Perks →
            </Link>
          )}
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Dismiss banner"
            className="text-oj-sand/60 transition-colors hover:text-oj-cream text-sm"
          >
            ✕
          </button>
        </div>
      </div>
    </div>
  );
}
