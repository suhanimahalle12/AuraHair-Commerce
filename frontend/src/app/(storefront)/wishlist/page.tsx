import type { Metadata } from "next";
import { getSystemPageSeo } from "@/lib/catalog";
import { seoToMetadata } from "@/lib/seo";
import { PageHero } from "@/components/layout/PageHero";
import { WishlistPageView } from "@/components/wishlist/WishlistPageView";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getSystemPageSeo("wishlist");
  return seoToMetadata(seo, {
    title: "Your Wishlist | OJAS",
    description: "Rituals you're keeping an eye on.",
    path: "/wishlist",
  });
}

export default function WishlistPage() {
  return (
    <div className="mx-auto max-w-7xl px-6 sm:px-8 lg:px-12 pb-[clamp(72px,10vw,128px)] pt-[clamp(48px,7vw,88px)]">
      <PageHero eyebrow="Kept" title="Your wishlist" />
      <WishlistPageView />
    </div>
  );
}
