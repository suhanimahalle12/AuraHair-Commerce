"use client";

import { useWishlist } from "@/components/wishlist/WishlistProvider";
import { HeartIcon } from "@/components/ui/Icons";

export function WishlistButton({ slug, className }: { slug: string; className?: string }) {
  const { isWished, toggle } = useWishlist();
  const wished = isWished(slug);

  return (
    <button
      type="button"
      // Some form-autofill browser extensions inject an `fdprocessedid`
      // attribute onto buttons/inputs after SSR, tripping a harmless
      // hydration warning. Suppress it for this interactive control.
      suppressHydrationWarning
      aria-label={wished ? "Remove from wishlist" : "Add to wishlist"}
      aria-pressed={wished}
      onClick={() => toggle(slug)}
      className={
        className ??
        `flex h-9 w-9 items-center justify-center rounded-full border shadow-sm backdrop-blur-md transition-all duration-300 ${
          wished
            ? "border-oj-forest bg-oj-forest text-oj-cream"
            : "border-transparent bg-white/90 text-oj-forest hover:bg-oj-forest hover:text-oj-cream"
        }`
      }
    >
      <HeartIcon className={wished ? "h-[16px] w-[16px] fill-current" : "h-[16px] w-[16px]"} />
    </button>
  );
}
