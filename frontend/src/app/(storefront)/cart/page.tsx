import type { Metadata } from "next";
import { getBestSellers, getSystemPageSeo, toProductCard } from "@/lib/catalog";
import { seoToMetadata } from "@/lib/seo";
import { CartPageView } from "@/components/cart/CartPageView";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getSystemPageSeo("cart");
  return seoToMetadata(seo, {
    title: "Your Cart | OJAS",
    description: "Review your OJAS ritual before checkout.",
    path: "/cart",
  });
}

export default async function CartPage() {
  const upsell = (await getBestSellers(6)).map(toProductCard);

  return (
    <div className="mx-auto max-w-7xl px-6 sm:px-8 lg:px-12 py-16 lg:py-24">
      <CartPageView upsell={upsell} />
    </div>
  );
}
