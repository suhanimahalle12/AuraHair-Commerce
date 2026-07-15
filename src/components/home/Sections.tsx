import Image from "next/image";
import Link from "next/link";
import { Reveal } from "@/components/ui/Reveal";
import { ProductCard } from "@/components/product/ProductCard";
import { NewsletterForm } from "@/components/layout/NewsletterForm";
import { getBestSellers, getCollectionWithProducts, toProductCard } from "@/lib/catalog";
import type { HomepageSection } from "@/models";

/**
 * Homepage band renderers (CLAUDE.md §3.1) — every band is driven by an
 * admin-managed HomepageSection document; nothing on Home is hardcoded copy.
 * `config` is Mixed in the schema, so each renderer narrows it defensively.
 */

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {};
}

function SectionHeading({ title, subtitle }: { title?: string; subtitle?: string }) {
  if (!title && !subtitle) return null;
  return (
    <Reveal className="mb-10 flex flex-col items-center gap-3 text-center">
      {title ? (
        <h2 className="font-display text-3xl font-500 text-oj-forest sm:text-4xl">{title}</h2>
      ) : null}
      {subtitle ? (
        <p className="max-w-xl font-body text-sm font-300 leading-relaxed text-oj-ink/70">
          {subtitle}
        </p>
      ) : null}
    </Reveal>
  );
}

function CtaLink({ cta, dark = false }: { cta?: { label?: string; href?: string }; dark?: boolean }) {
  if (!cta?.label || !cta?.href) return null;
  return (
    <Link
      href={cta.href}
      className={`inline-block border px-8 py-3.5 font-body text-[11px] font-600 uppercase tracking-[0.28em] transition-colors duration-500 ${
        dark
          ? "border-oj-sand/40 text-oj-sand hover:border-oj-gold-light hover:text-oj-gold-light"
          : "oj-wipe border-oj-forest bg-oj-forest text-oj-sand"
      }`}
    >
      {cta.label}
    </Link>
  );
}

function HeroSection({ section }: { section: HomepageSection }) {
  return (
    <section className="relative overflow-hidden bg-oj-forest-deep px-6 py-28 text-center sm:py-40">
      {/* Radial gradients, not blur filters — same soft glow at a fraction of
          the raster cost (blur-3xl over ~400px layers is a CWV tax). */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.14]">
        <div
          className="oj-float absolute -left-24 top-10 h-96 w-96"
          style={{ background: "radial-gradient(circle, var(--oj-gold) 0%, transparent 65%)" }}
        />
        <div
          className="oj-float-slow absolute -right-16 bottom-0 h-80 w-80"
          style={{ background: "radial-gradient(circle, var(--oj-gold-light) 0%, transparent 65%)" }}
        />
      </div>
      {/* CSS-only entrance: the LCP text paints in the first frame (§7 CWV). */}
      <div className="oj-hero-enter relative mx-auto flex max-w-3xl flex-col items-center gap-8">
        <p className="font-body text-[11px] font-600 uppercase tracking-[0.42em] text-oj-gold-light">
          Ayurvedic Atelier
        </p>
        <h1 className="font-display text-5xl font-500 leading-tight text-oj-sand sm:text-7xl">
          {section.title}
        </h1>
        {section.subtitle ? (
          <p className="max-w-xl font-body text-base font-300 leading-relaxed text-oj-sand/80">
            {section.subtitle}
          </p>
        ) : null}
        <CtaLink cta={section.cta} dark />
      </div>
    </section>
  );
}

async function FeaturedCollectionSection({ section }: { section: HomepageSection }) {
  const slug = String(asRecord(section.config).collectionSlug ?? "");
  if (!slug) return null;
  const collection = await getCollectionWithProducts(slug);
  if (!collection || collection.products.length === 0) return null;

  const cards = (collection.products as unknown as Parameters<typeof toProductCard>[0][]).map(
    toProductCard,
  );

  return (
    <section className="mx-auto max-w-7xl px-6 py-20">
      <SectionHeading title={section.title ?? collection.title} subtitle={section.subtitle} />
      <div className="grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-4">
        {cards.map((p, i) => (
          <Reveal key={p.id} delay={i * 0.08}>
            <ProductCard product={p} />
          </Reveal>
        ))}
      </div>
      {section.cta?.label && section.cta.href ? (
        <Reveal className="mt-12 text-center">
          <CtaLink cta={section.cta} />
        </Reveal>
      ) : null}
    </section>
  );
}

async function BestSellersSection({ section }: { section: HomepageSection }) {
  const limit = Number(asRecord(section.config).limit) || 4;
  const products = await getBestSellers(limit);
  if (products.length === 0) return null;

  return (
    <section className="bg-oj-sand/30 py-20">
      <div className="mx-auto max-w-7xl px-6">
        <SectionHeading title={section.title} subtitle={section.subtitle} />
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-4">
          {products.map(toProductCard).map((p, i) => (
            <Reveal key={p.id} delay={i * 0.08}>
              <ProductCard product={p} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function WhyChooseUsSection({ section }: { section: HomepageSection }) {
  const items = (asRecord(section.config).items ?? []) as { title?: string; body?: string }[];
  if (!Array.isArray(items) || items.length === 0) return null;

  return (
    <section className="mx-auto max-w-7xl px-6 py-20">
      <SectionHeading title={section.title} subtitle={section.subtitle} />
      <div className="grid gap-px overflow-hidden border border-oj-forest/10 bg-oj-forest/10 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((item, i) => (
          <Reveal key={i} delay={i * 0.08} className="bg-oj-cream">
            <div className="flex h-full flex-col gap-3 p-8">
              <span className="font-display text-3xl text-oj-gold">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="font-body text-sm font-700 uppercase tracking-[0.18em] text-oj-forest">
                {item.title}
              </h3>
              <p className="font-body text-sm font-300 leading-relaxed text-oj-ink/70">{item.body}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function IngredientStorySection({ section }: { section: HomepageSection }) {
  return (
    <section className="bg-oj-forest px-6 py-24 text-center">
      <Reveal className="mx-auto flex max-w-2xl flex-col items-center gap-6">
        <p className="font-body text-[11px] font-600 uppercase tracking-[0.42em] text-oj-gold-light">
          Provenance
        </p>
        <h2 className="font-display text-4xl font-500 text-oj-sand">{section.title}</h2>
        {section.subtitle ? (
          <p className="font-body text-sm font-300 leading-relaxed text-oj-sand/75">
            {section.subtitle}
          </p>
        ) : null}
        <CtaLink cta={section.cta} dark />
      </Reveal>
    </section>
  );
}

function FounderSection({ section }: { section: HomepageSection }) {
  const media = section.media[0];
  return (
    <section className="mx-auto grid max-w-6xl items-center gap-12 px-6 py-24 lg:grid-cols-2">
      <Reveal>
        <div className="relative aspect-[4/5] overflow-hidden bg-oj-sand/50">
          {media ? (
            <Image src={media.url} alt={media.alt} fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
          ) : (
            <div className="flex h-full items-center justify-center">
              <span className="font-display text-6xl uppercase tracking-[0.34em] text-oj-gold/40">
                Ojas
              </span>
            </div>
          )}
        </div>
      </Reveal>
      <Reveal delay={0.15} className="flex flex-col gap-6">
        <p className="font-body text-[11px] font-600 uppercase tracking-[0.42em] text-oj-gold">
          The founder
        </p>
        <h2 className="font-display text-4xl font-500 leading-tight text-oj-forest">
          {section.title}
        </h2>
        {section.body ? (
          <p className="font-body text-base font-300 leading-relaxed text-oj-ink/75">{section.body}</p>
        ) : null}
        <div>
          <CtaLink cta={section.cta} />
        </div>
      </Reveal>
    </section>
  );
}

function TestimonialsSection({ section }: { section: HomepageSection }) {
  const quotes = (asRecord(section.config).quotes ?? []) as { text?: string; author?: string }[];
  if (!Array.isArray(quotes) || quotes.length === 0) return null;

  return (
    <section className="bg-oj-sand/30 px-6 py-20">
      <div className="mx-auto max-w-7xl">
        <SectionHeading title={section.title} subtitle={section.subtitle} />
        <div className="grid gap-8 md:grid-cols-3">
          {quotes.map((q, i) => (
            <Reveal key={i} delay={i * 0.1}>
              <figure className="flex h-full flex-col gap-4 border border-oj-forest/10 bg-oj-cream p-8">
                <blockquote className="font-display text-xl font-400 italic leading-relaxed text-oj-forest">
                  “{q.text}”
                </blockquote>
                <figcaption className="mt-auto font-body text-[11px] font-600 uppercase tracking-[0.22em] text-oj-gold">
                  {q.author}
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function NewsletterSection({ section }: { section: HomepageSection }) {
  return (
    <section id="newsletter" className="px-6 py-24">
      <Reveal className="mx-auto flex max-w-xl flex-col items-center gap-6 text-center">
        <h2 className="font-display text-3xl font-500 text-oj-forest sm:text-4xl">{section.title}</h2>
        {section.subtitle ? (
          <p className="font-body text-sm font-300 leading-relaxed text-oj-ink/70">
            {section.subtitle}
          </p>
        ) : null}
        <NewsletterForm source="homepage" />
      </Reveal>
    </section>
  );
}

export async function RenderSection({ section }: { section: HomepageSection }) {
  switch (section.type) {
    case "hero":
      return <HeroSection section={section} />;
    case "featured-collection":
      return <FeaturedCollectionSection section={section} />;
    case "best-sellers":
      return <BestSellersSection section={section} />;
    case "why-choose-us":
      return <WhyChooseUsSection section={section} />;
    case "ingredient-story":
      return <IngredientStorySection section={section} />;
    case "founder":
      return <FounderSection section={section} />;
    case "testimonials":
      return <TestimonialsSection section={section} />;
    case "newsletter":
      return <NewsletterSection section={section} />;
    default:
      // press / instagram / transformation renderers arrive with their CMS
      // editors in Phase 5 — unknown types never break the page.
      return null;
  }
}
