import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getIngredientWithProducts, toProductCard } from "@/lib/catalog";
import { seoToMetadata } from "@/lib/seo";
import { composePageJsonLd, webPageJsonLd } from "@/lib/jsonld";
import { JsonLd } from "@/components/seo/JsonLd";
import { Reveal } from "@/components/ui/Reveal";
import { ShareRail } from "@/components/layout/ShareRail";
import { PageHero } from "@/components/layout/PageHero";
import { ProductCard } from "@/components/product/ProductCard";

export const revalidate = 300;

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const data = await getIngredientWithProducts(slug);
  if (!data) return { title: "Ingredient not found | OJAS" };
  return seoToMetadata(data.ingredient.seo, {
    title: `${data.ingredient.name} for Hair | OJAS Ingredient Library`,
    description: data.ingredient.story?.slice(0, 155) ?? "",
    path: `/ingredients/${data.ingredient.slug}`,
  });
}

export default async function IngredientPage({ params }: PageProps) {
  const { slug } = await params;
  const data = await getIngredientWithProducts(slug);
  if (!data) notFound();
  const { ingredient, products } = data;
  const keyFacts = ingredient.seo?.keyFacts ?? [];

  const graphs = composePageJsonLd({
    primary: webPageJsonLd({
      name: ingredient.seo?.metaTitle || `${ingredient.name} for hair`,
      path: `/ingredients/${ingredient.slug}`,
      description: ingredient.seo?.metaDescription || ingredient.story?.slice(0, 200),
      schemaType: ingredient.seo?.schemaType,
    }),
    seo: ingredient.seo,
    breadcrumbs: [
      { name: "Home", path: "/" },
      { name: "Ingredients", path: "/ingredients" },
      { name: ingredient.name, path: `/ingredients/${ingredient.slug}` },
    ],
  });

  return (
    <div className="mx-auto max-w-7xl px-6 sm:px-8 lg:px-12 py-[clamp(56px,8vw,112px)]">
      <JsonLd graphs={graphs} />
      <ShareRail title={`${ingredient.name} — OJAS`} path={`/ingredients/${ingredient.slug}`} />
      <PageHero
        eyebrow={ingredient.botanicalName ?? "The herb"}
        title={ingredient.name}
        quickAnswer={ingredient.seo?.quickAnswer}
      />

      <div className="grid gap-14 lg:grid-cols-3 lg:gap-20">
        <div className="flex max-w-[68ch] flex-col gap-14 lg:col-span-2">
          {ingredient.story ? (
            <Reveal>
              <h2 className="mb-5 font-display text-[clamp(28px,3.4vw,38px)] font-400 leading-tight text-oj-forest">The sourcing</h2>
              <p className="font-body text-[15px] font-300 leading-[1.85] text-oj-ink/85">
                {ingredient.story}
              </p>
            </Reveal>
          ) : null}
          {ingredient.scienceNotes ? (
            <Reveal delay={0.05}>
              <h2 className="mb-5 font-display text-[clamp(28px,3.4vw,38px)] font-400 leading-tight text-oj-forest">The science</h2>
              <p className="font-body text-[15px] font-300 leading-[1.85] text-oj-ink/85">
                {ingredient.scienceNotes}
              </p>
            </Reveal>
          ) : null}
          {ingredient.benefits.length > 0 ? (
            <Reveal delay={0.1}>
              <h2 className="mb-5 font-display text-[clamp(28px,3.4vw,38px)] font-400 leading-tight text-oj-forest">In your hair</h2>
              <ul className="flex flex-col border-t border-oj-taupe/40">
                {ingredient.benefits.map((benefit) => (
                  <li key={benefit} className="flex items-start gap-4 border-b border-oj-taupe/40 py-4 font-body text-[14.5px] font-300 leading-[1.75] text-oj-ink/85">
                    <span aria-hidden="true" className="mt-[11px] h-px w-4 shrink-0 bg-oj-gold" />
                    {benefit}
                  </li>
                ))}
              </ul>
            </Reveal>
          ) : null}
        </div>

        {keyFacts.length > 0 ? (
          <Reveal delay={0.1}>
            <aside aria-label="Key facts" className="rounded-[2px] border border-oj-taupe/40 bg-white p-8 lg:sticky lg:top-28">
              <h2 className="oj-eyebrow border-b border-oj-taupe/30 pb-4">
                Key facts
              </h2>
              <dl className="mt-6 flex flex-col gap-5">
                {keyFacts.map((fact) => (
                  <div key={fact.label}>
                    <dt className="font-body text-[10px] font-600 uppercase tracking-[0.24em] text-oj-muted">
                      {fact.label}
                    </dt>
                    <dd className="mt-1.5 font-display text-[19px] leading-snug text-oj-forest">{fact.value}</dd>
                  </div>
                ))}
              </dl>
            </aside>
          </Reveal>
        ) : null}
      </div>

      {products.length > 0 ? (
        <section aria-labelledby="ingredient-products" className="mt-[clamp(72px,10vw,140px)] border-t border-oj-taupe/30 pt-[clamp(56px,8vw,96px)]">
          <h2 id="ingredient-products" className="mb-[clamp(40px,6vw,64px)] text-center font-display text-[clamp(32px,4.4vw,52px)] font-400 leading-tight text-oj-forest">
            Where {ingredient.name.toLowerCase()} works
          </h2>
          <div className="grid grid-cols-2 gap-x-4 gap-y-14 sm:gap-x-6 lg:grid-cols-3 lg:gap-x-8">
            {products.map(toProductCard).map((p, i) => (
              <Reveal key={p.id} delay={i * 0.06}>
                <ProductCard product={p} />
              </Reveal>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
