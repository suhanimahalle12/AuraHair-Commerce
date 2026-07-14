import type { Metadata } from "next";
import { getHomepageSections, getSystemPageSeo } from "@/lib/catalog";
import { seoToMetadata } from "@/lib/seo";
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
  const sections = await getHomepageSections();

  return (
    <>
      {sections.map((section) => (
        <RenderSection key={String(section._id)} section={section} />
      ))}
    </>
  );
}
