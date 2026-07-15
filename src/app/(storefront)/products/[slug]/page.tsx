import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getProductBySlug,
  getProductQA,
  getProductReviews,
  getSettings,
  toProductCard,
} from "@/lib/catalog";
import { seoToMetadata } from "@/lib/seo";
import { composePageJsonLd, productJsonLd } from "@/lib/jsonld";
import { JsonLd } from "@/components/seo/JsonLd";
import { AeoBlock } from "@/components/seo/AeoBlock";
import { Reveal } from "@/components/ui/Reveal";
import { Gallery } from "@/components/product/Gallery";
import { PurchasePanel, type VariantOption } from "@/components/product/PurchasePanel";
import { RatingStars } from "@/components/product/RatingStars";
import { ProductCard } from "@/components/product/ProductCard";
import { AskQuestionForm } from "@/components/product/AskQuestionForm";
import { RecentlyViewedRecorder } from "@/components/product/RecentlyViewedRecorder";
import { WishlistButton } from "@/components/wishlist/WishlistButton";

export const revalidate = 300;

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Product not found | OJAS" };
  return seoToMetadata(product.seo, {
    title: `${product.name} | OJAS`,
    description: product.shortDescription ?? "",
    path: `/products/${product.slug}`,
    image: product.images[0]?.url,
  });
}

const FORMAT_LABELS: Record<string, string> = {
  oil: "Hair oil",
  shampoo: "Cleanser",
  serum: "Serum",
  "scalp-treatment": "Scalp treatment",
  "hair-mask": "Masque",
};

export default async function ProductPage({ params }: PageProps) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const [reviews, qaThreads, settings] = await Promise.all([
    getProductReviews(String(product._id)),
    getProductQA(String(product._id)),
    getSettings(),
  ]);

  const graphs = composePageJsonLd({
    primary: productJsonLd(product, product.seo, settings),
    seo: product.seo,
    breadcrumbs: [
      { name: "Home", path: "/" },
      { name: "Shop", path: "/shop" },
      { name: product.name, path: `/products/${product.slug}` },
    ],
  });

  const variants: VariantOption[] = product.variants.map((v) => ({
    sku: v.sku,
    label: v.label,
    pricePaise: v.pricePaise,
    compareAtPricePaise: v.compareAtPricePaise ?? null,
    available: v.stockOnHand - v.stockReserved > 0,
    maxQuantity: Math.max(0, v.stockOnHand - v.stockReserved),
  }));

  const ingredients = product.ingredients as unknown as { name: string; slug: string }[];
  const concerns = product.concerns as unknown as { title: string; slug: string }[];
  const related = (product.relatedProducts as unknown as Parameters<typeof toProductCard>[0][]).map(
    toProductCard,
  );

  return (
    <div className="mx-auto max-w-7xl px-6 py-12">
      <JsonLd graphs={graphs} />
      <RecentlyViewedRecorder slug={product.slug} />
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-8 font-body text-[11px] uppercase tracking-[0.18em] text-oj-ink/70">
        <ol className="flex flex-wrap gap-2">
          <li>
            <Link href="/" className="transition-colors hover:text-oj-gold">Home</Link>
            <span className="ml-2">/</span>
          </li>
          <li>
            <Link href="/shop" className="transition-colors hover:text-oj-gold">Shop</Link>
            <span className="ml-2">/</span>
          </li>
          <li aria-current="page" className="text-oj-forest">{product.name}</li>
        </ol>
      </nav>

      <div className="grid gap-12 lg:grid-cols-2">
        <Gallery
          images={product.images.map((i) => ({ url: i.url, alt: i.alt || product.name }))}
          productName={product.name}
        />

        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-3">
            <p className="font-body text-[11px] font-600 uppercase tracking-[0.28em] text-oj-gold-text">
              {FORMAT_LABELS[product.format] ?? product.format}
            </p>
            <div className="flex items-start justify-between gap-4">
              <h1 className="font-display text-4xl font-500 leading-tight text-oj-forest">
                {product.name}
              </h1>
              <WishlistButton slug={product.slug} />
            </div>
            <RatingStars rating={product.ratingAvg} count={product.ratingCount} />
            {product.shortDescription ? (
              <p className="font-body text-base font-300 leading-relaxed text-oj-ink/75">
                {product.shortDescription}
              </p>
            ) : null}
          </div>

          <PurchasePanel slug={product.slug} name={product.name} variants={variants} />

          {product.benefits.length > 0 ? (
            <ul className="flex flex-col gap-2 border-t border-oj-forest/10 pt-6">
              {product.benefits.map((b) => (
                <li key={b} className="flex items-start gap-3 font-body text-sm font-300 text-oj-ink/80">
                  <span aria-hidden="true" className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-oj-gold" />
                  {b}
                </li>
              ))}
            </ul>
          ) : null}

          {concerns.length > 0 ? (
            <p className="font-body text-xs text-oj-ink/75">
              Part of the ritual for{" "}
              {concerns.map((c, i) => (
                <span key={c.slug}>
                  {i > 0 ? ", " : ""}
                  <Link
                    href={`/concerns/${c.slug}`}
                    className="text-oj-gold-text underline underline-offset-4"
                  >
                    {c.title.toLowerCase()}
                  </Link>
                </span>
              ))}
              .
            </p>
          ) : null}
        </div>
      </div>

      {/* AEO: quick answer + key facts, server-rendered plain text (§7) */}
      <div className="mt-14">
        <AeoBlock seo={product.seo} />
      </div>

      {/* Story / how to / ingredients */}
      <div className="mt-20 grid gap-12 border-t border-oj-forest/10 pt-16 lg:grid-cols-3">
        <Reveal className="lg:col-span-1">
          <h2 className="font-display text-2xl font-500 text-oj-forest">The formula</h2>
          {product.description ? (
            <div
              className="prose-ojas mt-4 flex flex-col gap-4 font-body text-sm font-300 leading-relaxed text-oj-ink/80 [&_em]:italic [&_p]:m-0"
              dangerouslySetInnerHTML={{ __html: product.description }}
            />
          ) : null}
        </Reveal>
        <Reveal delay={0.1}>
          <h2 className="font-display text-2xl font-500 text-oj-forest">The ritual</h2>
          {product.howToUse ? (
            <p className="mt-4 font-body text-sm font-300 leading-relaxed text-oj-ink/80">
              {product.howToUse}
            </p>
          ) : null}
        </Reveal>
        <Reveal delay={0.2}>
          <h2 className="font-display text-2xl font-500 text-oj-forest">Inside the bottle</h2>
          {ingredients.length > 0 ? (
            <div className="mt-4 flex flex-wrap gap-2">
              {ingredients.map((ing) => (
                <Link
                  key={ing.slug}
                  href={`/ingredients/${ing.slug}`}
                  className="border border-oj-forest/20 px-4 py-2 font-body text-xs text-oj-forest transition-colors hover:border-oj-gold hover:text-oj-gold"
                >
                  {ing.name}
                </Link>
              ))}
            </div>
          ) : null}
          {product.fullIngredientsList ? (
            <p className="mt-4 font-body text-xs font-300 leading-relaxed text-oj-ink/75">
              {product.fullIngredientsList}
            </p>
          ) : null}
        </Reveal>
      </div>

      {/* Reviews */}
      <section aria-labelledby="reviews-heading" className="mt-20 border-t border-oj-forest/10 pt-16">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="reviews-heading" className="font-display text-3xl font-500 text-oj-forest">
              Kept rituals
            </h2>
            <p className="mt-2 font-body text-sm font-300 text-oj-ink/75">
              {product.ratingCount > 0
                ? `${product.ratingAvg.toFixed(1)} out of 5 across ${product.ratingCount} reviews.`
                : "No reviews yet — this formula is waiting for its first keeper."}
            </p>
          </div>
        </div>
        {reviews.length > 0 ? (
          <div className="grid gap-6 md:grid-cols-2">
            {reviews.map((review) => (
              <Reveal key={String(review._id)}>
                <article className="flex h-full flex-col gap-3 border border-oj-forest/10 bg-white/40 p-7">
                  <div className="flex items-center justify-between gap-4">
                    <RatingStars rating={review.rating} count={1} showCount={false} />
                    {review.verifiedPurchase ? (
                      <span className="border border-oj-gold/40 px-2.5 py-1 font-body text-[9px] font-700 uppercase tracking-[0.18em] text-oj-gold">
                        Verified purchase
                      </span>
                    ) : null}
                  </div>
                  {review.title ? (
                    <h3 className="font-display text-lg font-500 text-oj-forest">{review.title}</h3>
                  ) : null}
                  <p className="font-body text-sm font-300 leading-relaxed text-oj-ink/80">
                    {review.body}
                  </p>
                  <p className="mt-auto font-body text-[11px] font-600 uppercase tracking-[0.22em] text-oj-ink/75">
                    {review.authorName}
                  </p>
                </article>
              </Reveal>
            ))}
          </div>
        ) : null}
      </section>

      {/* Q&A */}
      <section aria-labelledby="qa-heading" className="mt-20 border-t border-oj-forest/10 pt-16">
        <h2 id="qa-heading" className="font-display text-3xl font-500 text-oj-forest">
          Questions, answered
        </h2>
        <div className="mt-8 flex flex-col gap-8">
          {qaThreads.length > 0 ? (
            <dl className="flex max-w-3xl flex-col gap-6">
              {qaThreads.map((thread) => (
                <div key={String(thread._id)} className="border-b border-oj-forest/10 pb-6">
                  <dt className="font-body text-sm font-600 text-oj-forest">
                    Q · {thread.question.body}
                  </dt>
                  {thread.answers.map((answer, i) => (
                    <dd key={i} className="mt-3 font-body text-sm font-300 leading-relaxed text-oj-ink/80">
                      <span className="font-600 text-oj-gold">
                        {answer.isStaff ? "The atelier" : answer.authorName}:
                      </span>{" "}
                      {answer.body}
                    </dd>
                  ))}
                </div>
              ))}
            </dl>
          ) : (
            <p className="font-body text-sm font-300 text-oj-ink/75">
              No questions yet — ask the first.
            </p>
          )}
          <AskQuestionForm slug={product.slug} />
        </div>
      </section>

      {/* Related */}
      {related.length > 0 ? (
        <section aria-labelledby="related-heading" className="mt-20 border-t border-oj-forest/10 pt-16">
          <h2 id="related-heading" className="mb-10 text-center font-display text-3xl font-500 text-oj-forest">
            Completes the ritual
          </h2>
          <div className="grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-3">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
