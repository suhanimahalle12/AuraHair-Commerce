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
    <div className="mx-auto max-w-7xl px-6 sm:px-8 lg:px-12 py-[clamp(56px,8vw,112px)]">
      <PageHero
        eyebrow="The library"
        title="From soil to bottle"
        intro="Every hero herb we use, traced to a district and a family we can name — with the tradition and the science side by side."
      />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7">
        {ingredients.map((ingredient, i) => (
          <Reveal key={ingredient.slug} delay={i * 0.06}>
            <Link
              href={`/ingredients/${ingredient.slug}`}
              className="oj-lift group flex h-full flex-col gap-2.5 rounded-[2px] border border-oj-taupe/40 bg-white p-8 transition-colors duration-500 hover:border-oj-gold/60"
            >
              <h2 className="font-display text-[28px] font-400 leading-[1.15] text-oj-forest transition-colors duration-500 group-hover:text-oj-gold-text">
                {ingredient.name}
              </h2>
              {ingredient.botanicalName ? (
                <p className="font-display text-[15px] italic text-oj-gold-text">{ingredient.botanicalName}</p>
              ) : null}
              {ingredient.benefits[0] ? (
                <p className="mt-2 font-body text-[14px] font-300 leading-[1.8] text-oj-ink/75">
                  {ingredient.benefits[0]}
                </p>
              ) : null}
              <span className="mt-auto border-t border-oj-taupe/30 pt-5 font-body text-[10.5px] font-600 uppercase tracking-[0.28em] text-oj-forest transition-colors duration-300 group-hover:text-oj-gold-text">
                The story →
              </span>
            </Link>
          </Reveal>
        ))}
      </div>
    </div>
  );
}
