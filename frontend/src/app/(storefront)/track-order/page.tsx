import type { Metadata } from "next";
import { getSystemPageSeo } from "@/lib/catalog";
import { seoToMetadata } from "@/lib/seo";
import { PageHero } from "@/components/layout/PageHero";
import { TrackOrderView } from "@/components/track/TrackOrderView";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getSystemPageSeo("track-order");
  return seoToMetadata(seo, {
    title: "Track Your Order | OJAS",
    description: "Live tracking by order number and email.",
    path: "/track-order",
  });
}

export default function TrackOrderPage() {
  return (
    <div className="mx-auto max-w-5xl px-6 sm:px-8 py-16 lg:py-24">
      <PageHero
        eyebrow="Track order"
        title="Where is my ritual?"
        intro="Enter your order number and the email you used at checkout — both are in your confirmation email."
      />
      <TrackOrderView />
    </div>
  );
}
