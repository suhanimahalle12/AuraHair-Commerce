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
    <div className="mx-auto max-w-6xl px-6 py-14">
      <JsonLd graphs={graphs} />
      <ShareRail title={`${ingredient.name} — OJAS`} path={`/ingredients/${ingredient.slug}`} />
      <PageHero
        eyebrow={ingredient.botanicalName ?? "The herb"}
        title={ingredient.name}
        quickAnswer={ingredient.seo?.quickAnswer}
      />

      <div className="grid gap-12 lg:grid-cols-3">
        <div className="flex flex-col gap-10 lg:col-span-2">
          {ingredient.story ? (
            <Reveal>
              <h2 className="mb-3 font-display text-2xl font-500 text-oj-forest">The sourcing</h2>
              <p className="font-body text-[15px] font-300 leading-relaxed text-oj-ink/85">
                {ingredient.story}
              </p>
            </Reveal>
          ) : null}
          {ingredient.scienceNotes ? (
            <Reveal delay={0.05}>
              <h2 className="mb-3 font-display text-2xl font-500 text-oj-forest">The science</h2>
              <p className="font-body text-[15px] font-300 leading-relaxed text-oj-ink/85">
                {ingredient.scienceNotes}
              </p>
            </Reveal>
          ) : null}
          {ingredient.benefits.length > 0 ? (
            <Reveal delay={0.1}>
              <h2 className="mb-3 font-display text-2xl font-500 text-oj-forest">In your hair</h2>
              <ul className="flex flex-col gap-2">
                {ingredient.benefits.map((benefit) => (
                  <li key={benefit} className="flex items-start gap-3 font-body text-sm font-300 text-oj-ink/85">
                    <span aria-hidden="true" className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-oj-gold" />
                    {benefit}
                  </li>
                ))}
              </ul>
            </Reveal>
          ) : null}
        </div>

        {keyFacts.length > 0 ? (
          <Reveal delay={0.1}>
            <aside aria-label="Key facts" className="border border-oj-forest/15 bg-white/40 p-7">
              <h2 className="font-body text-[11px] font-700 uppercase tracking-[0.28em] text-oj-gold">
                Key facts
              </h2>
              <dl className="mt-5 flex flex-col gap-4">
                {keyFacts.map((fact) => (
                  <div key={fact.label}>
                    <dt className="font-body text-[11px] font-600 uppercase tracking-[0.18em] text-oj-forest/80">
                      {fact.label}
                    </dt>
                    <dd className="mt-1 font-body text-sm text-oj-ink">{fact.value}</dd>
                  </div>
                ))}
              </dl>
            </aside>
          </Reveal>
        ) : null}
      </div>

      {products.length > 0 ? (
        <section aria-labelledby="ingredient-products" className="mt-20 border-t border-oj-forest/10 pt-14">
          <h2 id="ingredient-products" className="mb-10 text-center font-display text-3xl font-500 text-oj-forest">
            Where {ingredient.name.toLowerCase()} works
          </h2>
          <div className="grid grid-cols-2 gap-x-6 gap-y-12 lg:grid-cols-3">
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
