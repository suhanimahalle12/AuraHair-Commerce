import type { Metadata } from "next";
import { getHomepageSections, getSettings, getSystemPageSeo } from "@/lib/catalog";
import { seoToMetadata } from "@/lib/seo";
import { composePageJsonLd, organizationJsonLd } from "@/lib/jsonld";
import { JsonLd } from "@/components/seo/JsonLd";
import { RenderSection } from "@/components/home/Sections";

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getSystemPageSeo("home");
  return seoToMetadata(seo, {
    title: "OJAS — Ayurvedic Atelier",
    description: "Premium, small-batch Ayurvedic haircare, made the slow way.",
    path: "/",
  });
}

export default async function HomePage() {
  const [sections, settings, seo] = await Promise.all([
    getHomepageSections(),
    getSettings(),
    getSystemPageSeo("home"),
  ]);

  // Organization on Home with sameAs from Settings + page entityLinks (§7 GEO).
  const graphs = composePageJsonLd({
    primary: organizationJsonLd(settings, seo?.entityLinks ?? []),
    seo,
  });

  return (
    <>
      <JsonLd graphs={graphs} />
      {sections.map((section) => (
        <RenderSection key={String(section._id)} section={section} />
      ))}
    </>
  );
}
