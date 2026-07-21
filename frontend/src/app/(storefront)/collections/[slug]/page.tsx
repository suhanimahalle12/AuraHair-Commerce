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
      <section className="bg-oj-forest text-oj-sand">
        <div className="mx-auto max-w-[900px] px-6 py-[clamp(56px,8vw,110px)] text-center">
          <p className="font-body text-[12px] font-600 uppercase tracking-[0.24em] text-oj-gold-light mb-4">
            Curated Collection
          </p>
          <h1 className="font-display font-500 leading-none text-oj-sand text-[clamp(44px,6.5vw,88px)]">
            {collection.title}
          </h1>
          {collection.description ? (
            <p className="mt-5 mx-auto max-w-[520px] font-body text-lg font-300 leading-[1.7] text-oj-sand/70">
              {collection.description}
            </p>
          ) : null}
          
          {/* Other collections tab pills */}
          {allCollections.length > 1 ? (
            <div className="mt-9 flex flex-wrap gap-2.5 justify-center">
              {allCollections.map((c) => {
                const active = c.slug === slug;
                return (
                  <Link
                    key={c.slug}
                    href={`/collections/${c.slug}`}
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

      {/* ── Product grid ────────────────────────────────────────────────── */}
      {cards.length > 0 ? (
        <section className="mx-auto max-w-7xl px-6 py-[clamp(56px,8vw,100px)]">
          <div className="grid grid-cols-2 gap-x-6 gap-y-12 lg:grid-cols-4">
            {cards.map((p, i) => (
              <Reveal key={p.id} delay={i * 0.06}>
                <ProductCard product={p} />
              </Reveal>
            ))}
          </div>
        </section>
      ) : (
        <div className="mx-auto max-w-7xl px-6 py-24 text-center">
          <p className="font-display text-2xl text-oj-forest">No formulas in this collection yet.</p>
          <p className="mt-2 font-body text-sm text-oj-ink/60">Check back soon for new releases from our atelier.</p>
        </div>
      )}
    </div>
  );
}
