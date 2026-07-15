import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCollectionWithProducts, toProductCard } from "@/lib/catalog";
import { seoToMetadata } from "@/lib/seo";
import { Reveal } from "@/components/ui/Reveal";
import { PageHero } from "@/components/layout/PageHero";
import { ProductCard } from "@/components/product/ProductCard";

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

  const cards = (collection.products as unknown as Parameters<typeof toProductCard>[0][]).map(
    toProductCard,
  );

  return (
    <div className="mx-auto max-w-7xl px-6 py-14">
      <PageHero
        eyebrow="The collection"
        title={collection.title}
        intro={collection.description}
        quickAnswer={collection.seo?.quickAnswer}
      />
      <div className="grid grid-cols-2 gap-x-6 gap-y-12 lg:grid-cols-4">
        {cards.map((p, i) => (
          <Reveal key={p.id} delay={i * 0.06}>
            <ProductCard product={p} />
          </Reveal>
        ))}
      </div>
    </div>
  );
}
