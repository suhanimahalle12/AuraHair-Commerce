import type { Metadata } from "next";
import { PageHero } from "@/components/layout/PageHero";
import { RecentlyViewedView } from "@/components/product/RecentlyViewedView";

export const metadata: Metadata = {
  title: "Recently Viewed | OJAS",
  description: "Formulas you've looked at recently.",
  robots: { index: false, follow: true },
};

export default function RecentlyViewedPage() {
  return (
    <div className="mx-auto max-w-7xl px-6 sm:px-8 lg:px-12 pb-[clamp(72px,10vw,128px)] pt-[clamp(48px,7vw,88px)]">
      <PageHero eyebrow="Retrace" title="Recently viewed" />
      <RecentlyViewedView />
    </div>
  );
}
