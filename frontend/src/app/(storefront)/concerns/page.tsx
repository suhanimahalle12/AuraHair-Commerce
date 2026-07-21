import type { Metadata } from "next";
import Link from "next/link";
import { getConcerns } from "@/lib/catalog";
import { Reveal } from "@/components/ui/Reveal";
import { PageHero } from "@/components/layout/PageHero";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Hair Concerns | OJAS",
  description:
    "Rituals by what your hair is asking for: hair fall, dandruff, premature greying, dryness and frizz, thinning.",
};

export default async function ConcernsPage() {
  const concerns = await getConcerns();

  return (
    <div className="mx-auto max-w-6xl px-6 py-14">
      <PageHero
        eyebrow="Hair concerns"
        title="Begin with what your hair is asking for"
        intro="Each concern page reads the problem honestly, then prescribes the ritual — education first, products second."
      />
      <div className="grid gap-6 md:grid-cols-2">
        {concerns.map((concern, i) => (
          <Reveal key={concern.slug} delay={i * 0.06}>
            <Link
              href={`/concerns/${concern.slug}`}
              className="group flex h-full flex-col gap-3 border border-oj-forest/15 bg-white/40 p-8 transition-colors duration-500 hover:border-oj-gold/50"
            >
              <h2 className="font-display text-2xl font-500 text-oj-forest transition-colors group-hover:text-oj-gold">
                {concern.title}
              </h2>
              {concern.intro ? (
                <p className="font-body text-sm font-300 leading-relaxed text-oj-ink/70">
                  {concern.intro}
                </p>
              ) : null}
              <span className="mt-auto pt-3 font-body text-[11px] font-600 uppercase tracking-[0.22em] text-oj-forest underline-offset-4 group-hover:text-oj-gold group-hover:underline">
                Read the ritual →
              </span>
            </Link>
          </Reveal>
        ))}
      </div>
    </div>
  );
}
