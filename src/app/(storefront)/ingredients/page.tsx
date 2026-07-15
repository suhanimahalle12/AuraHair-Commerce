import type { Metadata } from "next";
import Link from "next/link";
import { getIngredients } from "@/lib/catalog";
import { Reveal } from "@/components/ui/Reveal";
import { PageHero } from "@/components/layout/PageHero";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Ingredient Library | OJAS",
  description:
    "Every hero herb OJAS uses, traced to its farm: amla, bhringraj, brahmi, hibiscus, methi, neem — sourcing, benefits and science.",
};

export default async function IngredientsPage() {
  const ingredients = await getIngredients();

  return (
    <div className="mx-auto max-w-6xl px-6 py-14">
      <PageHero
        eyebrow="The library"
        title="From soil to bottle"
        intro="Every hero herb we use, traced to a district and a family we can name — with the tradition and the science side by side."
      />
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {ingredients.map((ingredient, i) => (
          <Reveal key={ingredient.slug} delay={i * 0.06}>
            <Link
              href={`/ingredients/${ingredient.slug}`}
              className="group flex h-full flex-col gap-2 border border-oj-forest/15 bg-white/40 p-8 transition-colors duration-500 hover:border-oj-gold/50"
            >
              <h2 className="font-display text-2xl font-500 text-oj-forest transition-colors group-hover:text-oj-gold">
                {ingredient.name}
              </h2>
              {ingredient.botanicalName ? (
                <p className="font-body text-xs italic text-oj-gold">{ingredient.botanicalName}</p>
              ) : null}
              {ingredient.benefits[0] ? (
                <p className="mt-1 font-body text-sm font-300 leading-relaxed text-oj-ink/70">
                  {ingredient.benefits[0]}
                </p>
              ) : null}
              <span className="mt-auto pt-3 font-body text-[11px] font-600 uppercase tracking-[0.22em] text-oj-forest underline-offset-4 group-hover:text-oj-gold group-hover:underline">
                The story →
              </span>
            </Link>
          </Reveal>
        ))}
      </div>
    </div>
  );
}
