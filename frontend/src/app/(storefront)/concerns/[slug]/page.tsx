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
      <section className="bg-oj-forest-deep text-oj-sand">
        <div className="mx-auto max-w-[900px] px-6 sm:px-8 py-[clamp(72px,10vw,140px)] text-center">
          <p className="font-body text-[10.5px] font-600 uppercase tracking-[0.32em] text-oj-gold-light mb-6">
            Shop by Concern
          </p>
          <h1 className="font-display font-400 leading-[0.98] tracking-[-0.01em] text-oj-cream text-[clamp(44px,6.5vw,92px)]">
            {concern.title}
          </h1>
          {concern.intro ? (
            <p className="mt-7 mx-auto max-w-[540px] font-body text-[16px] font-300 leading-[1.85] text-oj-sand/75">
              {concern.intro}
            </p>
          ) : null}
          {/* Other concern pills */}
          {allConcerns.length > 1 ? (
            <div className="mt-11 flex flex-wrap gap-2.5 justify-center">
              {allConcerns.map((c) => {
                const active = c.slug === slug;
                return (
                  <Link
                    key={String(c._id)}
                    href={`/concerns/${c.slug}`}
                    className={`rounded-full border px-5 py-2.5 font-body text-[10.5px] font-600 uppercase tracking-[0.2em] transition-all duration-500 ${
                      active
                        ? "border-oj-gold-light bg-oj-gold-light text-oj-forest-deep"
                        : "border-oj-gold-light/25 text-oj-sand/85 hover:border-oj-gold-light hover:text-oj-gold-light"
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
        <div className="mx-auto max-w-7xl px-6 sm:px-8 lg:px-12 py-[clamp(64px,9vw,120px)]">
          <div className="grid gap-14 lg:grid-cols-3 lg:gap-20">
            <Reveal className="lg:col-span-2">
              <div
                className="flex max-w-[68ch] flex-col gap-6 font-body text-[15px] font-300 leading-[1.85] text-oj-ink/85 [&_p]:m-0 [&_h2]:mt-4 [&_h2]:font-display [&_h2]:text-[30px] [&_h2]:font-400 [&_h2]:leading-tight [&_h2]:text-oj-forest [&_h3]:font-display [&_h3]:text-[23px] [&_h3]:font-400 [&_h3]:text-oj-forest [&_a]:text-oj-gold-text [&_a]:underline [&_a]:underline-offset-4 [&_strong]:font-600 [&_strong]:text-oj-forest"
                dangerouslySetInnerHTML={{ __html: concern.content }}
              />
            </Reveal>
            {(concern.seo?.keyFacts ?? []).length > 0 ? (
              <Reveal delay={0.1}>
                <aside
                  aria-label="Key facts"
                  className="rounded-[2px] border border-oj-taupe/40 bg-white p-8 lg:sticky lg:top-28"
                >
                  <h2 className="oj-eyebrow border-b border-oj-taupe/30 pb-4">
                    Key facts
                  </h2>
                  <dl className="mt-6 flex flex-col gap-5">
                    {concern.seo.keyFacts.map((fact) => (
                      <div key={fact.label}>
                        <dt className="font-body text-[10px] font-600 uppercase tracking-[0.24em] text-oj-muted">
                          {fact.label}
                        </dt>
                        <dd className="mt-1.5 font-display text-[19px] leading-snug text-oj-forest">{fact.value}</dd>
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
          className="mx-auto max-w-7xl px-6 sm:px-8 lg:px-12 border-t border-oj-taupe/30 py-[clamp(72px,10vw,140px)]"
        >
          <div className="mb-[clamp(40px,6vw,72px)] text-center">
            <p className="oj-eyebrow mb-5">
              The Prescription
            </p>
            <h2
              id="ritual-products"
              className="font-display font-400 leading-[1.05] text-oj-forest text-[clamp(32px,4.4vw,56px)]"
            >
              Your recommended ritual
            </h2>
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-14 sm:gap-x-6 lg:grid-cols-4 lg:gap-x-8">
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
          className="mx-auto max-w-7xl px-6 sm:px-8 lg:px-12 border-t border-oj-taupe/30 pb-[clamp(72px,10vw,140px)] pt-[clamp(56px,8vw,96px)]"
        >
          <h2
            id="concern-faq"
            className="mb-10 font-display text-[clamp(30px,4vw,44px)] font-400 leading-tight text-oj-forest"
          >
            Asked often
          </h2>
          <dl className="flex max-w-3xl flex-col border-t border-oj-taupe/40">
            {concern.seo.faqEntries.map((entry) => (
              <div key={entry.question} className="border-b border-oj-taupe/40 py-7">
                <dt className="font-display text-[21px] font-500 leading-snug text-oj-forest">{entry.question}</dt>
                <dd className="mt-3 max-w-[68ch] font-body text-[14.5px] font-300 leading-[1.85] text-oj-ink/80">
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
