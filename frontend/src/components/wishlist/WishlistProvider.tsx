"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useToast } from "@/components/ui/ToastProvider";

/**
 * Wishlist state. Guests keep slugs in localStorage; members sync with the
 * server wishlist. On first authenticated load, any guest slugs are merged
 * into the account and the local copy is cleared.
 */

const STORAGE_KEY = "ojas-wishlist";
const MERGED_FLAG = "ojas-wishlist-merged";

interface WishlistContextValue {
  slugs: Set<string>;
  isWished: (slug: string) => boolean;
  toggle: (slug: string) => Promise<void>;
  /** True once auth state is known and the initial list is loaded. */
  ready: boolean;
  isMember: boolean;
}

const WishlistContext = createContext<WishlistContextValue | null>(null);

export function useWishlist(): WishlistContextValue {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error("useWishlist must be used within WishlistProvider");
  return ctx;
}

function readLocal(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? parsed.filter((s): s is string => typeof s === "string") : [];
  } catch {
    return [];
  }
}

function writeLocal(slugs: string[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(slugs.slice(0, 50)));
  } catch {
    // Storage full/blocked — wishlist just won't persist for this guest.
  }
}

export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const { toast } = useToast();
  const [slugs, setSlugs] = useState<Set<string>>(new Set());
  const [ready, setReady] = useState(false);
  const [isMember, setIsMember] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const sessionRes = await fetch("/api/auth/session", { cache: "no-store" });
        const session = (await sessionRes.json()) as { user?: { id?: string } };
        const authed = Boolean(session?.user?.id);
        if (cancelled) return;
        setIsMember(authed);

        if (!authed) {
          setSlugs(new Set(readLocal()));
          return;
        }

        // Member: merge any guest wishlist once, then adopt the server list.
        const local = readLocal();
        const needsMerge = local.length > 0 && sessionStorage.getItem(MERGED_FLAG) !== "1";
        const res = await fetch("/api/wishlist/merge", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ slugs: needsMerge ? local : [] }),
        });
        if (res.ok) {
          const body = (await res.json()) as { slugs: string[] };
          if (!cancelled) setSlugs(new Set(body.slugs));
          localStorage.removeItem(STORAGE_KEY);
          sessionStorage.setItem(MERGED_FLAG, "1");
        }
      } catch {
        if (!cancelled) setSlugs(new Set(readLocal()));
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const toggle = useCallback(
    async (slug: string) => {
      const wished = slugs.has(slug);
      const next = new Set(slugs);
      if (wished) next.delete(slug);
      else next.add(slug);
      setSlugs(next); // optimistic

      if (!isMember) {
        writeLocal([...next]);
        toast(wished ? "Removed from your wishlist." : "Kept in your wishlist.");
        return;
      }

      try {
        const res = wished
          ? await fetch(`/api/wishlist?slug=${encodeURIComponent(slug)}`, { method: "DELETE" })
          : await fetch("/api/wishlist", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ slug }),
            });
        if (!res.ok) throw new Error();
        toast(wished ? "Removed from your wishlist." : "Kept in your wishlist.");
      } catch {
        setSlugs(slugs); // roll back
        toast("We couldn't update your wishlist just now.", "error");
      }
    },
    [slugs, isMember, toast],
  );

  const isWished = useCallback((slug: string) => slugs.has(slug), [slugs]);

  return (
    <WishlistContext.Provider value={{ slugs, isWished, toggle, ready, isMember }}>
      {children}
    </WishlistContext.Provider>
  );
}
