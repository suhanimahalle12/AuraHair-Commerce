import type { Metadata } from "next";
import Link from "next/link";
import { getCollections } from "@/lib/catalog";
import { Reveal } from "@/components/ui/Reveal";
import { PageHero } from "@/components/layout/PageHero";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Collections | OJAS",
  description: "Curated OJAS collections — rituals grouped by intent, from the founders' originals to scalp revival.",
};

export default async function CollectionsPage() {
  const collections = await getCollections();

  return (
    <div className="mx-auto max-w-6xl px-6 py-14">
      <PageHero
        eyebrow="Collections"
        title="Rituals, grouped by intent"
        intro="Each collection is a complete thought — formulas chosen to work together, not a shelf to browse alone."
      />
      <div className="flex flex-col gap-8">
        {collections.map((collection, i) => (
          <Reveal key={collection.slug} delay={i * 0.08}>
            <Link
              href={`/collections/${collection.slug}`}
              className="group flex flex-col gap-3 border border-oj-forest/15 bg-white/40 p-10 transition-colors duration-500 hover:border-oj-gold/50 sm:p-14"
            >
              <span className="font-body text-[11px] font-600 uppercase tracking-[0.28em] text-oj-gold">
                {collection.products.length} formulas
              </span>
              <h2 className="font-display text-3xl font-500 text-oj-forest transition-colors group-hover:text-oj-gold sm:text-4xl">
                {collection.title}
              </h2>
              {collection.description ? (
                <p className="max-w-2xl font-body text-sm font-300 leading-relaxed text-oj-ink/70">
                  {collection.description}
                </p>
              ) : null}
              <span className="mt-2 font-body text-[11px] font-600 uppercase tracking-[0.22em] text-oj-forest underline-offset-4 group-hover:text-oj-gold group-hover:underline">
                Explore the collection →
              </span>
            </Link>
          </Reveal>
        ))}
      </div>
    </div>
  );
}
