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
    <div className="mx-auto max-w-7xl px-6 sm:px-8 lg:px-12 py-[clamp(56px,8vw,112px)]">
      <PageHero
        eyebrow="Hair concerns"
        title="Begin with what your hair is asking for"
        intro="Each concern page reads the problem honestly, then prescribes the ritual — education first, products second."
      />
      <div className="grid gap-5 md:grid-cols-2 lg:gap-7">
        {concerns.map((concern, i) => (
          <Reveal key={concern.slug} delay={i * 0.06}>
            <Link
              href={`/concerns/${concern.slug}`}
              className="oj-lift group flex h-full flex-col gap-4 rounded-[2px] border border-oj-taupe/40 bg-white p-8 transition-colors duration-500 hover:border-oj-gold/60 sm:p-10"
            >
              <h2 className="font-display text-[30px] font-400 leading-[1.15] text-oj-forest transition-colors duration-500 group-hover:text-oj-gold-text">
                {concern.title}
              </h2>
              {concern.intro ? (
                <p className="font-body text-[14.5px] font-300 leading-[1.8] text-oj-ink/75">
                  {concern.intro}
                </p>
              ) : null}
              <span className="mt-auto border-t border-oj-taupe/30 pt-5 font-body text-[10.5px] font-600 uppercase tracking-[0.28em] text-oj-forest transition-colors duration-300 group-hover:text-oj-gold-text">
                Read the ritual →
              </span>
            </Link>
          </Reveal>
        ))}
      </div>
    </div>
  );
}
