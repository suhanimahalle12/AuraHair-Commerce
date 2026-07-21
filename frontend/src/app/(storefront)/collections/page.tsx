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
  "linear-gradient(135deg, #1f3b2e, #16281f)",
  "linear-gradient(135deg, #2e4034, #1f3b2e)",
  "linear-gradient(135deg, #3a463e, #16281f)",
];

export default async function CollectionsPage() {
  const collections = await getCollections();

  return (
    <div className="mx-auto max-w-7xl px-6 py-14">
      <header className="mb-14 text-center">
        <p className="font-body text-[11px] font-600 uppercase tracking-[0.24em] text-oj-gold-text mb-3">
          The Collections
        </p>
        <h1 className="font-display font-500 leading-none text-oj-forest text-[clamp(40px,6vw,72px)]">
          Rituals by intent
        </h1>
        <p className="mt-4 mx-auto max-w-[460px] font-body text-sm font-300 leading-relaxed text-oj-ink/70">
          Each collection is a complete thought — formulas chosen to work together, not a shelf to browse alone.
        </p>
      </header>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {collections.map((collection, i) => {
          const bg = GRADIETNS[i % GRADIETNS.length];
          return (
            <Reveal key={collection.slug} delay={i * 0.08}>
              <Link
                href={`/collections/${collection.slug}`}
                className="group relative flex aspect-[4/5] flex-col justify-end overflow-hidden rounded-2xl p-8 text-oj-sand transition-transform duration-500 hover:-translate-y-1.5"
                style={{ background: bg }}
              >
                {/* Decorative glow overlay */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-40 transition-opacity duration-500 group-hover:opacity-60"
                  style={{
                    background:
                      "radial-gradient(circle at 50% -20%, var(--oj-gold-light) 0%, transparent 65%)",
                  }}
                />
                
                <div className="relative z-10 flex flex-col gap-2">
                  <span className="font-body text-[10px] font-600 uppercase tracking-[0.2em] text-oj-gold-light">
                    {collection.products.length} {collection.products.length === 1 ? "formula" : "formulas"}
                  </span>
                  <h2 className="font-display text-[28px] font-500 leading-tight text-oj-sand transition-colors group-hover:text-oj-gold-light">
                    {collection.title}
                  </h2>
                  {collection.description ? (
                    <p className="font-body text-xs font-300 leading-relaxed text-oj-sand/70 line-clamp-3 mt-1">
                      {collection.description}
                    </p>
                  ) : null}
                  <div className="mt-4 font-body text-[11px] font-600 uppercase tracking-[0.14em] text-oj-gold-light">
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
