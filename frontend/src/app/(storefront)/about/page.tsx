import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPolicy } from "@/lib/catalog";
import { seoToMetadata } from "@/lib/seo";
import { composePageJsonLd, webPageJsonLd } from "@/lib/jsonld";
import { JsonLd } from "@/components/seo/JsonLd";
import { PageHero } from "@/components/layout/PageHero";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const policy = await getPolicy("about");
  if (!policy || policy.status !== "published") return { title: "About Us | OJAS — Ayurvedic Atelier" };
  return seoToMetadata(policy.seo, {
    title: policy.seo?.metaTitle || `${policy.title} | OJAS`,
    description: policy.seo?.metaDescription || `${policy.title} of OJAS — Ayurvedic Atelier.`,
    path: "/about",
  });
}

export default async function AboutPage() {
  const policy = await getPolicy("about");
  if (!policy || policy.status !== "published") notFound();

  const graphs = composePageJsonLd({
    primary: webPageJsonLd({
      name: policy.seo?.metaTitle || policy.title,
      path: "/about",
      schemaType: policy.seo?.schemaType,
    }),
    seo: policy.seo,
    breadcrumbs: [
      { name: "Home", path: "/" },
      { name: policy.title, path: "/about" },
    ],
  });

  const displayDate = policy.publishedAt || policy.updatedAt;

  return (
    <div className="mx-auto max-w-3xl px-6 sm:px-8 py-[clamp(56px,8vw,112px)]">
      <JsonLd graphs={graphs} />
      <PageHero eyebrow="About Us" title={policy.title} />
      {policy.featuredImage ? (
        <div
          className="mb-12 h-64 w-full bg-cover bg-center rounded-[2px] border border-oj-taupe/30 sm:h-80"
          style={{ backgroundImage: `url('${policy.featuredImage}')` }}
        />
      ) : null}
      <div
        className="flex flex-col gap-6 font-body text-[15.5px] font-300 leading-[1.9] text-oj-ink/85 [&_h2]:mt-6 [&_h2]:font-display [&_h2]:text-[32px] [&_h2]:font-400 [&_h2]:leading-tight [&_h2]:text-oj-forest [&_h3]:mt-4 [&_h3]:font-display [&_h3]:text-[24px] [&_h3]:font-400 [&_h3]:text-oj-forest [&_p]:m-0 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_a]:text-oj-gold-text [&_a]:underline [&_a]:decoration-oj-gold/50 [&_a]:underline-offset-4 [&_a:hover]:decoration-oj-gold-text"
        dangerouslySetInnerHTML={{ __html: policy.content }}
      />
      <p className="mt-16 border-t border-oj-taupe/40 pt-7 font-body text-[11px] uppercase tracking-[0.16em] text-oj-muted">
        Last updated{" "}
        {new Date(displayDate).toLocaleDateString("en-IN", { dateStyle: "long" })}.
      </p>
    </div>
  );
}
