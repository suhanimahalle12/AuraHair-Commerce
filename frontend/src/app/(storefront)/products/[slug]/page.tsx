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
import { ProductCard } from "@/components/product/ProductCard";
import { AskQuestionForm } from "@/components/product/AskQuestionForm";
import { RecentlyViewedRecorder } from "@/components/product/RecentlyViewedRecorder";
import { WishlistButton } from "@/components/wishlist/WishlistButton";
import { PdpAccordion } from "@/components/product/PdpAccordion";
import { ReviewSection } from "@/components/product/ReviewSection";
import { formatPaise } from "@/lib/money";
import type { Ingredient } from "@backend/models";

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

  const ingredients = product.ingredients as unknown as Ingredient[];
  const concerns = product.concerns as unknown as { title: string; slug: string }[];
  const related = (product.relatedProducts as unknown as Parameters<typeof toProductCard>[0][]).map(
    toProductCard,
  );

  // Build accordion sections from product data
  const accordionSections = [
    {
      title: "The formula",
      body: product.description ?? "",
    },
    {
      title: "How to use",
      body: product.howToUse ?? "",
    },
    {
      title: "Inside the bottle",
      body:
        ingredients.length > 0
          ? ingredients.map((i) => i.name).join(", ")
          : product.fullIngredientsList ?? "",
    },
    {
      title: "Shipping & returns",
      body: "Free express delivery on all orders. Complimentary gift wrap. 30-day ritual guarantee — if you are not in love, we arrange a pickup and refund you in full.",
    },
  ].filter((s) => s.body);

  // Default price for display
  const defaultVariant = variants.find((v) => v.available) ?? variants[0];
  const showSavePercent =
    defaultVariant?.compareAtPricePaise && defaultVariant.compareAtPricePaise > defaultVariant.pricePaise
      ? Math.round(
          ((defaultVariant.compareAtPricePaise - defaultVariant.pricePaise) /
            defaultVariant.compareAtPricePaise) *
            100,
        )
      : null;

  return (
    <div>
      <JsonLd graphs={graphs} />
      <RecentlyViewedRecorder slug={product.slug} />

      {/* ── Breadcrumb ──────────────────────────────────────────────────── */}
      <nav
        aria-label="Breadcrumb"
        className="mx-auto max-w-7xl px-6 pt-6 pb-2 font-body text-[12px] tracking-[0.06em] text-oj-ink/50"
      >
        <ol className="flex flex-wrap gap-2 items-center">
          <li>
            <Link href="/shop" className="transition-colors hover:text-oj-gold">
              Shop
            </Link>
            <span className="ml-2">·</span>
          </li>
          {concerns[0] ? (
            <li>
              <span className="text-oj-gold-text">{FORMAT_LABELS[product.format] ?? product.format}</span>
              <span className="ml-2">·</span>
            </li>
          ) : null}
          <li aria-current="page" className="text-oj-ink">
            {product.name}
          </li>
        </ol>
      </nav>

      {/* ── Main 2-col section ──────────────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-6 py-8 grid gap-14 lg:grid-cols-[1.05fr_0.95fr]">
        {/* Left: Gallery */}
        <div>
          <Gallery
            images={product.images.map((i) => ({ url: i.url, alt: i.alt || product.name }))}
            productName={product.name}
            accent={product.format}
          />
        </div>

        {/* Right: Purchase panel — sticky on desktop */}
        <div className="lg:sticky lg:top-24 lg:self-start flex flex-col gap-6">
          {/* Format + name */}
          <div>
            <p className="font-body text-[11px] font-600 uppercase tracking-[0.2em] text-oj-gold mb-3">
              {FORMAT_LABELS[product.format] ?? product.format}
            </p>
            <div className="flex items-start justify-between gap-4">
              <h1 className="font-display font-500 leading-[0.98] text-oj-forest text-[clamp(38px,5vw,60px)]">
                {product.name}
              </h1>
              <WishlistButton slug={product.slug} />
            </div>
            {/* Rating */}
            <div className="mt-4 flex items-center gap-3">
              <span className="tracking-[2px]" role="img" aria-label={`${product.ratingAvg.toFixed(1)} out of 5 stars`}>
                <span className="text-oj-gold-light">
                  {"★".repeat(Math.min(5, Math.max(0, Math.round(product.ratingAvg))))}
                </span>
                <span className="text-oj-forest/20">
                  {"★".repeat(5 - Math.min(5, Math.max(0, Math.round(product.ratingAvg))))}
                </span>
              </span>
              <span className="font-body text-[13px] text-oj-ink/60">
                {product.ratingAvg.toFixed(1)} · {product.ratingCount} reviews
              </span>
            </div>
            {/* Blurb */}
            {product.shortDescription ? (
              <p className="mt-5 font-body text-base font-300 leading-[1.75] text-oj-ink/75">
                {product.shortDescription}
              </p>
            ) : null}
          </div>

          {/* Price row */}
          {defaultVariant ? (
            <div className="flex items-baseline gap-4">
              <span className="font-display text-[38px] text-oj-forest leading-none">
                {formatPaise(defaultVariant.pricePaise)}
              </span>
              {defaultVariant.compareAtPricePaise &&
              defaultVariant.compareAtPricePaise > defaultVariant.pricePaise ? (
                <span className="font-body text-base text-oj-ink/40 line-through">
                  {formatPaise(defaultVariant.compareAtPricePaise)}
                </span>
              ) : null}
              {showSavePercent ? (
                <span className="rounded-full bg-[#EDE4D2] px-2.5 py-1 font-body text-[11px] font-600 uppercase tracking-[0.1em] text-[#6E7B3D]">
                  Save {showSavePercent}%
                </span>
              ) : null}
            </div>
          ) : null}

          {/* Purchase panel (client — variant selector + qty + add) */}
          <PurchasePanel slug={product.slug} name={product.name} variants={variants} />

          {/* Guarantee badges */}
          <div className="flex flex-wrap gap-5">
            {["Free express shipping", "Complimentary gift wrap", "30-day ritual guarantee"].map(
              (badge) => (
                <div
                  key={badge}
                  className="flex items-center gap-2 font-body text-[12px] text-oj-ink/70"
                >
                  <span className="text-oj-gold">✦</span> {badge}
                </div>
              ),
            )}
          </div>

          {/* Concern links */}
          {concerns.length > 0 ? (
            <p className="font-body text-xs text-oj-ink/60">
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

          {/* Accordion — description, how to use, ingredients, shipping */}
          <div className="border-t border-oj-forest/12 mt-2">
            <PdpAccordion sections={accordionSections} />
          </div>
        </div>
      </section>

      {/* ── Key Ingredients band (dark) ─────────────────────────────────── */}
      {ingredients.length > 0 ? (
        <section className="bg-oj-forest text-oj-sand">
          <div className="mx-auto max-w-7xl px-6 py-[clamp(56px,8vw,100px)]">
            <h2 className="mb-12 text-center font-display font-500 leading-none text-oj-sand text-[clamp(30px,4vw,48px)]">
              Inside the formula
            </h2>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {ingredients.slice(0, 3).map((ing, i) => {
                const sanskritFact = ing.seo?.keyFacts?.find(
                  (f) => f.label.toLowerCase() === "sanskrit name"
                )?.value;
                const sanskritName = sanskritFact || ing.botanicalName || ing.name;
                const shortBenefit = ing.benefits?.[0] || ing.story || "";
                return (
                  <Reveal key={ing.slug} delay={i * 0.1}>
                    <Link
                      href={`/ingredients/${ing.slug}`}
                      className="block rounded-2xl border border-oj-gold-light/30 bg-white/2 p-8 transition-colors hover:border-oj-gold-light"
                    >
                      {sanskritFact || ing.botanicalName ? (
                        <div className="font-display text-[34px] italic text-oj-gold-light">
                          {sanskritName}
                        </div>
                      ) : null}
                      <div className="mt-2 font-body text-[12px] font-600 uppercase tracking-[0.16em] text-oj-sand">
                        {ing.name}
                      </div>
                      {shortBenefit ? (
                        <p className="mt-3.5 font-body text-sm font-300 leading-[1.7] text-oj-sand/60">
                          {shortBenefit}
                        </p>
                      ) : null}
                    </Link>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>
      ) : null}

      {/* ── AEO block ──────────────────────────────────────────────────── */}
      <div className="mx-auto max-w-7xl px-6 mt-14">
        <AeoBlock seo={product.seo} />
      </div>

      {/* ── Reviews section ─────────────────────────────────────────────── */}
      <ReviewSection
        productName={product.name}
        productSlug={product.slug}
        ratingAvg={product.ratingAvg}
        ratingCount={product.ratingCount}
        reviews={reviews}
      />

      {/* ── Q&A ────────────────────────────────────────────────────────── */}
      <section
        aria-labelledby="qa-heading"
        className="mx-auto max-w-7xl px-6 mt-20 border-t border-oj-forest/10 pt-16 pb-20"
      >
        <h2 id="qa-heading" className="font-display text-3xl font-500 text-oj-forest mb-8">
          Questions, answered
        </h2>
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
      </section>

      {/* ── Related products ────────────────────────────────────────────── */}
      {related.length > 0 ? (
        <section className="mx-auto max-w-7xl px-6 py-[clamp(24px,4vw,60px)] border-t border-oj-forest/10">
          <h2 className="font-display font-500 text-oj-forest text-[clamp(30px,4vw,46px)] mb-10">
            Completes the ritual
          </h2>
          <div className="grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
