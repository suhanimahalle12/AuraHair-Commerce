import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPolicy } from "@/lib/catalog";
import { seoToMetadata } from "@/lib/seo";
import { composePageJsonLd, webPageJsonLd } from "@/lib/jsonld";
import { JsonLd } from "@/components/seo/JsonLd";
import { PageHero } from "@/components/layout/PageHero";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const policy = await getPolicy(slug);
  if (!policy || policy.status !== "published") return { title: "Page not found | OJAS" };
  return seoToMetadata(policy.seo, {
    title: policy.seo?.metaTitle || `${policy.title} | OJAS`,
    description: policy.seo?.metaDescription || `${policy.title} of OJAS — Ayurvedic Atelier.`,
    path: `/policies/${policy.slug}`,
  });
}

export default async function PolicyPage({ params }: PageProps) {
  const { slug } = await params;
  const policy = await getPolicy(slug);
  if (!policy || policy.status !== "published") notFound();

  const graphs = composePageJsonLd({
    primary: webPageJsonLd({
      name: policy.seo?.metaTitle || policy.title,
      path: `/policies/${policy.slug}`,
      schemaType: policy.seo?.schemaType,
    }),
    seo: policy.seo,
    breadcrumbs: [
      { name: "Home", path: "/" },
      { name: policy.title, path: `/policies/${policy.slug}` },
    ],
  });

  const displayDate = policy.publishedAt || policy.updatedAt;

  return (
    <div className="mx-auto max-w-3xl px-6 sm:px-8 py-[clamp(56px,8vw,112px)]">
      <JsonLd graphs={graphs} />
      <PageHero eyebrow="Support Page" title={policy.title} />
      {policy.featuredImage ? (
        <div
          className="mb-12 h-64 w-full rounded-[2px] border border-oj-taupe/30 bg-cover bg-center sm:h-80"
          style={{ backgroundImage: `url('${policy.featuredImage}')` }}
        />
      ) : null}
      <div
        className="flex max-w-[68ch] flex-col gap-6 font-body text-[15px] font-300 leading-[1.85] text-oj-ink/85 [&_h2]:mt-8 [&_h2]:border-t [&_h2]:border-oj-taupe/30 [&_h2]:pt-8 [&_h2]:font-display [&_h2]:text-[clamp(26px,3vw,32px)] [&_h2]:font-400 [&_h2]:leading-tight [&_h2]:text-oj-forest [&_h3]:mt-3 [&_h3]:font-display [&_h3]:text-[22px] [&_h3]:font-500 [&_h3]:text-oj-forest [&_li]:mt-1.5 [&_p]:m-0 [&_strong]:font-600 [&_strong]:text-oj-forest [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:marker:text-oj-gold [&_ol]:list-decimal [&_ol]:pl-5 [&_a]:text-oj-gold-text [&_a]:underline [&_a]:underline-offset-4"
        dangerouslySetInnerHTML={{ __html: policy.content }}
      />
      <p className="mt-16 border-t border-oj-taupe/40 pt-7 font-body text-[10.5px] font-600 uppercase tracking-[0.24em] text-oj-muted">
        Last updated{" "}
        {new Date(displayDate).toLocaleDateString("en-IN", { dateStyle: "long" })}.
      </p>
    </div>
  );
}
