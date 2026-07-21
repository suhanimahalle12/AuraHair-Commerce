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
    <div className="mx-auto max-w-7xl px-6 py-14">
      <PageHero eyebrow="Retrace" title="Recently viewed" />
      <RecentlyViewedView />
    </div>
  );
}
