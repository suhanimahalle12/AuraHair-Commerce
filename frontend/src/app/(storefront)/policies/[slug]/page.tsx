import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPolicy } from "@/lib/catalog";
import { seoToMetadata } from "@/lib/seo";
import { composePageJsonLd, webPageJsonLd } from "@/lib/jsonld";
import { JsonLd } from "@/components/seo/JsonLd";
import { PageHero } from "@/components/layout/PageHero";

export const revalidate = 300;

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const policy = await getPolicy(slug);
  if (!policy) return { title: "Policy not found | OJAS" };
  return seoToMetadata(policy.seo, {
    title: `${policy.title} | OJAS`,
    description: `${policy.title} of OJAS — Ayurvedic Atelier.`,
    path: `/policies/${policy.slug}`,
  });
}

export default async function PolicyPage({ params }: PageProps) {
  const { slug } = await params;
  const policy = await getPolicy(slug);
  if (!policy) notFound();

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

  return (
    <div className="mx-auto max-w-3xl px-6 py-14">
      <JsonLd graphs={graphs} />
      <PageHero eyebrow="Policy" title={policy.title} />
      <div
        className="flex flex-col gap-5 font-body text-[15px] font-300 leading-relaxed text-oj-ink/85 [&_h2]:mt-4 [&_h2]:font-display [&_h2]:text-2xl [&_h2]:font-500 [&_h2]:text-oj-forest [&_p]:m-0"
        dangerouslySetInnerHTML={{ __html: policy.content }}
      />
      <p className="mt-12 border-t border-oj-forest/10 pt-6 font-body text-xs text-oj-ink/75">
        Last updated{" "}
        {new Date(policy.updatedAt).toLocaleDateString("en-IN", { dateStyle: "long" })}.
      </p>
    </div>
  );
}
