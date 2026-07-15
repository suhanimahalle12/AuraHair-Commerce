import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getConcernWithProducts, toProductCard } from "@/lib/catalog";
import { seoToMetadata } from "@/lib/seo";
import { composePageJsonLd, webPageJsonLd } from "@/lib/jsonld";
import { JsonLd } from "@/components/seo/JsonLd";
import { Reveal } from "@/components/ui/Reveal";
import { ShareRail } from "@/components/layout/ShareRail";
import { PageHero } from "@/components/layout/PageHero";
import { ProductCard } from "@/components/product/ProductCard";

export const revalidate = 300;

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const concern = await getConcernWithProducts(slug);
  if (!concern) return { title: "Concern not found | OJAS" };
  return seoToMetadata(concern.seo, {
    title: `${concern.title} — Ayurvedic Ritual | OJAS`,
    description: concern.intro ?? "",
    path: `/concerns/${concern.slug}`,
  });
}

export default async function ConcernPage({ params }: PageProps) {
  const { slug } = await params;
  const concern = await getConcernWithProducts(slug);
  if (!concern) notFound();

  const cards = (concern.products as unknown as Parameters<typeof toProductCard>[0][]).map(
    toProductCard,
  );
  const keyFacts = concern.seo?.keyFacts ?? [];

  const graphs = composePageJsonLd({
    primary: webPageJsonLd({
      name: concern.seo?.metaTitle || concern.title,
      path: `/concerns/${concern.slug}`,
      description: concern.seo?.metaDescription || concern.intro,
      schemaType: concern.seo?.schemaType,
    }),
    seo: concern.seo,
    breadcrumbs: [
      { name: "Home", path: "/" },
      { name: "Concerns", path: "/concerns" },
      { name: concern.title, path: `/concerns/${concern.slug}` },
    ],
  });

  return (
    <div className="mx-auto max-w-6xl px-6 py-14">
      <JsonLd graphs={graphs} />
      <ShareRail title={concern.title} path={`/concerns/${concern.slug}`} />
      <PageHero
        eyebrow="The concern"
        title={concern.title}
        intro={concern.intro}
        quickAnswer={concern.seo?.quickAnswer}
      />

      <div className="grid gap-12 lg:grid-cols-3">
        <Reveal className="lg:col-span-2">
          {concern.content ? (
            <div
              className="flex flex-col gap-5 font-body text-[15px] font-300 leading-relaxed text-oj-ink/85 [&_p]:m-0"
              dangerouslySetInnerHTML={{ __html: concern.content }}
            />
          ) : null}
        </Reveal>
        {keyFacts.length > 0 ? (
          <Reveal delay={0.1}>
            <aside aria-label="Key facts" className="border border-oj-forest/15 bg-white/40 p-7">
              <h2 className="font-body text-[11px] font-700 uppercase tracking-[0.28em] text-oj-gold">
                Key facts
              </h2>
              <dl className="mt-5 flex flex-col gap-4">
                {keyFacts.map((fact) => (
                  <div key={fact.label}>
                    <dt className="font-body text-[11px] font-600 uppercase tracking-[0.18em] text-oj-forest/80">
                      {fact.label}
                    </dt>
                    <dd className="mt-1 font-body text-sm text-oj-ink">{fact.value}</dd>
                  </div>
                ))}
              </dl>
            </aside>
          </Reveal>
        ) : null}
      </div>

      {cards.length > 0 ? (
        <section aria-labelledby="ritual-products" className="mt-20 border-t border-oj-forest/10 pt-14">
          <h2 id="ritual-products" className="mb-10 text-center font-display text-3xl font-500 text-oj-forest">
            The ritual for {concern.title.toLowerCase()}
          </h2>
          <div className="grid grid-cols-2 gap-x-6 gap-y-12 lg:grid-cols-3">
            {cards.map((p, i) => (
              <Reveal key={p.id} delay={i * 0.06}>
                <ProductCard product={p} />
              </Reveal>
            ))}
          </div>
        </section>
      ) : null}

      {(concern.seo?.faqEntries ?? []).length > 0 ? (
        <section aria-labelledby="concern-faq" className="mt-20 border-t border-oj-forest/10 pt-14">
          <h2 id="concern-faq" className="mb-8 font-display text-2xl font-500 text-oj-forest">
            Asked often
          </h2>
          <dl className="flex max-w-3xl flex-col gap-6">
            {concern.seo.faqEntries.map((entry) => (
              <div key={entry.question} className="border-b border-oj-forest/10 pb-6">
                <dt className="font-body text-sm font-600 text-oj-forest">{entry.question}</dt>
                <dd className="mt-2 font-body text-sm font-300 leading-relaxed text-oj-ink/80">
                  {entry.answer}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ) : null}
    </div>
  );
}
