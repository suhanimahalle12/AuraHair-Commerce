import type { Metadata } from "next";
import Link from "next/link";
import { getCollections } from "@/lib/catalog";
import { Reveal } from "@/components/ui/Reveal";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Collections | OJAS",
  description: "Curated OJAS collections — rituals grouped by intent, from the founders' originals to scalp revival.",
};

const GRADIETNS = [
  "linear-gradient(135deg, #302820, #231D17)",
  "linear-gradient(135deg, #4A3E31, #302820)",
  "linear-gradient(135deg, #3E342A, #231D17)",
];

export default async function CollectionsPage() {
  const collections = await getCollections();

  return (
    <div className="mx-auto max-w-7xl px-6 sm:px-8 lg:px-12 py-[clamp(56px,8vw,112px)]">
      <header className="mb-[clamp(48px,7vw,88px)] text-center">
        <p className="oj-eyebrow mb-5">
          The Collections
        </p>
        <h1 className="font-display font-400 leading-[0.98] tracking-[-0.01em] text-oj-forest text-[clamp(42px,6vw,80px)]">
          Rituals by intent
        </h1>
        <p className="mt-6 mx-auto max-w-[480px] font-body text-[15px] font-300 leading-[1.85] text-oj-ink/75">
          Each collection is a complete thought — formulas chosen to work together, not a shelf to browse alone.
        </p>
      </header>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7">
        {collections.map((collection, i) => {
          const bg = GRADIETNS[i % GRADIETNS.length];
          return (
            <Reveal key={collection.slug} delay={i * 0.08}>
              <Link
                href={`/collections/${collection.slug}`}
                className="oj-lift group relative flex aspect-[4/5] flex-col justify-end overflow-hidden rounded-[2px] p-8 text-oj-sand transition-transform duration-700 ease-[cubic-bezier(.16,.84,.44,1)] hover:-translate-y-1 sm:p-10"
                style={{ background: bg }}
              >
                {/* Decorative glow overlay */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-30 transition-opacity duration-700 group-hover:opacity-50"
                  style={{
                    background:
                      "radial-gradient(circle at 50% -20%, var(--oj-gold-light) 0%, transparent 65%)",
                  }}
                />
                
                <div className="relative z-10 flex flex-col gap-2.5">
                  <span className="font-body text-[10px] font-600 uppercase tracking-[0.3em] text-oj-gold-light">
                    {collection.products.length} {collection.products.length === 1 ? "formula" : "formulas"}
                  </span>
                  <h2 className="font-display text-[32px] font-400 leading-[1.1] text-oj-cream transition-colors duration-500 group-hover:text-oj-gold-light">
                    {collection.title}
                  </h2>
                  {collection.description ? (
                    <p className="font-body text-[13px] font-300 leading-[1.75] text-oj-sand/75 line-clamp-3 mt-1">
                      {collection.description}
                    </p>
                  ) : null}
                  <div className="mt-5 border-t border-oj-gold-light/20 pt-4 font-body text-[10.5px] font-600 uppercase tracking-[0.26em] text-oj-gold-light">
                    Explore the ritual →
                  </div>
                </div>
              </Link>
            </Reveal>
          );
        })}
      </div>
    </div>
  );
}
