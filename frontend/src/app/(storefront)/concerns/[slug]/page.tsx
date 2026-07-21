import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getConcernWithProducts, toProductCard } from "@/lib/catalog";
import { connectDb } from "@backend/lib/db";
import { ConcernModel } from "@backend/models";
import { seoToMetadata } from "@/lib/seo";
import { composePageJsonLd, webPageJsonLd } from "@/lib/jsonld";
import { JsonLd } from "@/components/seo/JsonLd";
import { Reveal } from "@/components/ui/Reveal";
import { ShareRail } from "@/components/layout/ShareRail";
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

  // Other concerns for the tab pill row
  await connectDb();
  const allConcerns = await ConcernModel.find({ status: "published" })
    .sort({ order: 1 })
    .select("title slug")
    .lean();

  const cards = (concern.products as unknown as Parameters<typeof toProductCard>[0][]).map(
    toProductCard,
  );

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
    <div>
      <JsonLd graphs={graphs} />
      <ShareRail title={concern.title} path={`/concerns/${concern.slug}`} />

      {/* ── Dark hero section (reference style) ─────────────────────────── */}
      <section className="bg-oj-forest text-oj-sand">
        <div className="mx-auto max-w-[900px] px-6 py-[clamp(56px,8vw,110px)] text-center">
          <p className="font-body text-[12px] font-600 uppercase tracking-[0.24em] text-oj-gold-light mb-4">
            Shop by Concern
          </p>
          <h1 className="font-display font-500 leading-none text-oj-sand text-[clamp(44px,6.5vw,88px)]">
            {concern.title}
          </h1>
          {concern.intro ? (
            <p className="mt-5 mx-auto max-w-[520px] font-body text-lg font-300 leading-[1.7] text-oj-sand/70">
              {concern.intro}
            </p>
          ) : null}
          {/* Other concern pills */}
          {allConcerns.length > 1 ? (
            <div className="mt-9 flex flex-wrap gap-2.5 justify-center">
              {allConcerns.map((c) => {
                const active = c.slug === slug;
                return (
                  <Link
                    key={String(c._id)}
                    href={`/concerns/${c.slug}`}
                    className={`rounded-full border px-[18px] py-[10px] font-body text-[12px] font-600 uppercase tracking-[0.08em] transition-all duration-300 ${
                      active
                        ? "border-oj-gold-light bg-oj-gold-light text-oj-forest-deep"
                        : "border-oj-gold-light/30 text-oj-sand hover:border-oj-gold-light hover:bg-oj-gold-light/10"
                    }`}
                  >
                    {c.title}
                  </Link>
                );
              })}
            </div>
          ) : null}
        </div>
      </section>

      {/* ── Content + key facts ─────────────────────────────────────────── */}
      {concern.content ? (
        <div className="mx-auto max-w-6xl px-6 py-14">
          <div className="grid gap-12 lg:grid-cols-3">
            <Reveal className="lg:col-span-2">
              <div
                className="flex flex-col gap-5 font-body text-[15px] font-300 leading-relaxed text-oj-ink/85 [&_p]:m-0"
                dangerouslySetInnerHTML={{ __html: concern.content }}
              />
            </Reveal>
            {(concern.seo?.keyFacts ?? []).length > 0 ? (
              <Reveal delay={0.1}>
                <aside
                  aria-label="Key facts"
                  className="border border-oj-forest/15 bg-white/40 rounded-2xl p-7"
                >
                  <h2 className="font-body text-[11px] font-700 uppercase tracking-[0.28em] text-oj-gold">
                    Key facts
                  </h2>
                  <dl className="mt-5 flex flex-col gap-4">
                    {concern.seo.keyFacts.map((fact) => (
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
        </div>
      ) : null}

      {/* ── Recommended product grid ─────────────────────────────────────── */}
      {cards.length > 0 ? (
        <section
          aria-labelledby="ritual-products"
          className="mx-auto max-w-7xl px-6 py-[clamp(48px,7vw,90px)]"
        >
          <div className="mb-12 text-center">
            <p className="font-body text-[12px] font-600 uppercase tracking-[0.24em] text-oj-gold-text mb-3">
              The Prescription
            </p>
            <h2
              id="ritual-products"
              className="font-display font-500 leading-none text-oj-forest text-[clamp(30px,4vw,48px)]"
            >
              Your recommended ritual
            </h2>
          </div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-12 lg:grid-cols-4">
            {cards.map((p, i) => (
              <Reveal key={p.id} delay={i * 0.06}>
                <ProductCard product={p} />
              </Reveal>
            ))}
          </div>
        </section>
      ) : null}

      {/* ── FAQ ─────────────────────────────────────────────────────────── */}
      {(concern.seo?.faqEntries ?? []).length > 0 ? (
        <section
          aria-labelledby="concern-faq"
          className="mx-auto max-w-6xl px-6 pb-[clamp(56px,8vw,100px)] border-t border-oj-forest/10 pt-14"
        >
          <h2
            id="concern-faq"
            className="font-display text-2xl font-500 text-oj-forest mb-8"
          >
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
