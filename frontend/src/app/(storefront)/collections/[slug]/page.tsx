import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCollectionWithProducts, getCollections, toProductCard } from "@/lib/catalog";
import { seoToMetadata } from "@/lib/seo";
import { composePageJsonLd, webPageJsonLd } from "@/lib/jsonld";
import { JsonLd } from "@/components/seo/JsonLd";
import { Reveal } from "@/components/ui/Reveal";
import { ProductCard } from "@/components/product/ProductCard";
import Link from "next/link";

export const revalidate = 300;

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const collection = await getCollectionWithProducts(slug);
  if (!collection) return { title: "Collection not found | OJAS" };
  return seoToMetadata(collection.seo, {
    title: `${collection.title} | OJAS`,
    description: collection.description ?? "",
    path: `/collections/${collection.slug}`,
  });
}

export default async function CollectionPage({ params }: PageProps) {
  const { slug } = await params;
  const collection = await getCollectionWithProducts(slug);
  if (!collection) notFound();

  // Other collections for the pills row
  const allCollections = await getCollections();

  const cards = (collection.products as unknown as Parameters<typeof toProductCard>[0][]).map(
    toProductCard,
  );

  const graphs = composePageJsonLd({
    primary: webPageJsonLd({
      name: collection.seo?.metaTitle || collection.title,
      path: `/collections/${collection.slug}`,
      description: collection.seo?.metaDescription || collection.description,
      schemaType: collection.seo?.schemaType || "CollectionPage",
    }),
    seo: collection.seo,
    breadcrumbs: [
      { name: "Home", path: "/" },
      { name: "Collections", path: "/collections" },
      { name: collection.title, path: `/collections/${collection.slug}` },
    ],
  });

  return (
    <div>
      <JsonLd graphs={graphs} />
      
      {/* ── Dark forest hero section ────────────────────────────────────── */}
      <section className="bg-oj-forest-deep text-oj-sand">
        <div className="mx-auto max-w-[900px] px-6 sm:px-8 py-[clamp(72px,10vw,140px)] text-center">
          <p className="font-body text-[10.5px] font-600 uppercase tracking-[0.32em] text-oj-gold-light mb-6">
            Curated Collection
          </p>
          <h1 className="font-display font-400 leading-[0.98] tracking-[-0.01em] text-oj-cream text-[clamp(44px,6.5vw,92px)]">
            {collection.title}
          </h1>
          {collection.description ? (
            <p className="mt-7 mx-auto max-w-[540px] font-body text-[16px] font-300 leading-[1.85] text-oj-sand/75">
              {collection.description}
            </p>
          ) : null}
          
          {/* Other collections tab pills */}
          {allCollections.length > 1 ? (
            <div className="mt-11 flex flex-wrap gap-2.5 justify-center">
              {allCollections.map((c) => {
                const active = c.slug === slug;
                return (
                  <Link
                    key={c.slug}
                    href={`/collections/${c.slug}`}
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

      {/* ── Product grid ────────────────────────────────────────────────── */}
      {cards.length > 0 ? (
        <section className="mx-auto max-w-7xl px-6 sm:px-8 lg:px-12 py-[clamp(72px,10vw,140px)]">
          <div className="grid grid-cols-2 gap-x-4 gap-y-14 sm:gap-x-6 lg:grid-cols-4 lg:gap-x-8">
            {cards.map((p, i) => (
              <Reveal key={p.id} delay={i * 0.06}>
                <ProductCard product={p} />
              </Reveal>
            ))}
          </div>
        </section>
      ) : (
        <div className="mx-auto max-w-7xl px-6 sm:px-8 lg:px-12 py-[clamp(80px,12vw,160px)] text-center">
          <p className="font-display text-[28px] font-400 text-oj-forest">No formulas in this collection yet.</p>
          <p className="mt-3 font-body text-sm font-300 text-oj-muted">Check back soon for new releases from our atelier.</p>
        </div>
      )}
    </div>
  );
}
