import Image from "next/image";
import Link from "next/link";
import { Reveal } from "@/components/ui/Reveal";
import { ProductCard } from "@/components/product/ProductCard";
import { NewsletterForm } from "@/components/layout/NewsletterForm";
import { BottleIllustration } from "@/components/ui/BottleIllustration";
import {
  getBestSellers,
  getCollectionWithProducts,
  toProductCard,
} from "@/lib/catalog";
import { connectDb } from "@backend/lib/db";
import { ConcernModel, IngredientModel } from "@backend/models";
import type { HomepageSection } from "@backend/models";

/**
 * Homepage band renderers (CLAUDE.md §3.1).
 * Every band is driven by an admin-managed HomepageSection document.
 * `config` is Mixed in the schema, so each renderer narrows it defensively.
 */

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null
    ? (value as Record<string, unknown>)
    : {};
}

function asArray<T = unknown>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

/* ─────────────────────────── Shared sub-components ─────────────────────── */

function EyebrowLabel({ children, dark = false }: { children: React.ReactNode; dark?: boolean }) {
  return (
    <p
      className={`font-body text-[10.5px] font-600 uppercase tracking-[0.32em] mb-5 ${
        dark ? "text-oj-gold-light" : "text-oj-gold-text"
      }`}
    >
      {children}
    </p>
  );
}

function SectionHeading({
  title,
  subtitle,
  dark = false,
}: {
  title?: string;
  subtitle?: string;
  dark?: boolean;
}) {
  if (!title && !subtitle) return null;
  return (
    <Reveal className="mb-16 flex flex-col items-center gap-5 text-center">
      {title ? (
        <h2
          className={`font-display font-400 leading-[1.04] tracking-[-0.01em] text-[clamp(34px,4.6vw,58px)] ${
            dark ? "text-oj-sand" : "text-oj-forest"
          }`}
        >
          {title}
        </h2>
      ) : null}
      {subtitle ? (
        <p
          className={`max-w-xl font-body text-[15px] font-300 leading-[1.8] ${
            dark ? "text-oj-sand/70" : "text-oj-ink/70"
          }`}
        >
          {subtitle}
        </p>
      ) : null}
    </Reveal>
  );
}

function CtaLink({
  cta,
  dark = false,
}: {
  cta?: { label?: string; href?: string };
  dark?: boolean;
}) {
  if (!cta?.label || !cta?.href) return null;
  return (
    <Link
      href={cta.href}
      className={`inline-block rounded-[2px] border px-9 py-4 font-body text-[11px] font-600 uppercase tracking-[0.28em] transition-all duration-500 ${
        dark
          ? "border-oj-gold-light/50 text-oj-gold-light hover:border-oj-gold-light hover:bg-oj-gold-light hover:text-oj-forest-deep"
          : "border-oj-forest bg-oj-forest text-oj-cream oj-wipe"
      }`}
    >
      {cta.label}
    </Link>
  );
}

/* ──────────────────────────────── TRUST STRIP ───────────────────────────── */

const TRUST_ITEMS = [
  { icon: "✦", label: "100% Ayurvedic" },
  { icon: "✦", label: "Free express shipping" },
  { icon: "✦", label: "30-day guarantee" },
  { icon: "✦", label: "Complimentary gift wrap" },
  { icon: "✦", label: "Small-batch formula" },
];

function TrustStripSection() {
  return (
    <section className="border-y border-oj-taupe/40 bg-white">
      <div className="mx-auto flex max-w-7xl px-6 sm:px-8 lg:px-12 flex-wrap items-center justify-between gap-x-6 gap-y-5 py-7">
        {TRUST_ITEMS.map((t) => (
          <div
            key={t.label}
            className="flex flex-1 min-w-[150px] items-center justify-center gap-3"
          >
            <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full border border-oj-gold/50 font-display text-[11px] text-oj-gold-text">
              {t.icon}
            </div>
            <span className="font-body text-[10.5px] font-500 uppercase tracking-[0.18em] text-oj-forest xl:whitespace-nowrap">
              {t.label}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ────────────────────────────────── HERO ────────────────────────────────── */

function HeroSection({ section }: { section: HomepageSection }) {
  return (
    <>
      {/* Split-layout hero: text left, animated bottle right — matches reference */}
      <section className="relative mx-auto grid min-h-[calc(100vh-109px)] max-w-7xl px-6 sm:px-8 lg:px-12 items-center overflow-x-clip gap-12 py-14 lg:min-h-[calc(100vh-121px)] lg:grid-cols-[1.05fr_0.95fr] lg:py-16 ojHero">
        {/* Text side */}
        <div className="max-w-[560px]">
          <Reveal>
            <p className="mb-8 font-body text-[10.5px] font-600 uppercase tracking-[0.34em] text-oj-gold-text">
              Ayurvedic Haircare, Perfected
            </p>
            <h1 className="font-display font-400 leading-[0.98] tracking-[-0.015em] text-oj-forest text-[clamp(48px,6.4vw,92px)]">
              {section.title || "Ancient wisdom.\nModern ritual."}
            </h1>
            {section.subtitle ? (
              <p className="mt-8 max-w-[440px] font-body text-[16px] font-300 leading-[1.85] text-oj-ink/75">
                {section.subtitle}
              </p>
            ) : (
              <p className="mt-8 max-w-[440px] font-body text-[16px] font-300 leading-[1.85] text-oj-ink/75">
                Cold-pressed botanicals and clinically-guided actives, composed in small batches. A
                modern ritual rooted in five thousand years of Ayurveda.
              </p>
            )}
            <div className="mt-11 flex flex-wrap gap-3 sm:gap-4">
              <Link
                href="/shop"
                className="oj-wipe rounded-[2px] border border-oj-forest bg-oj-forest px-9 py-4 font-body text-[11px] font-600 uppercase tracking-[0.28em] text-oj-cream transition-all duration-500"
              >
                Explore the Collection
              </Link>
              <Link
                href="/concerns"
                className="rounded-[2px] border border-oj-forest/25 px-9 py-4 font-body text-[11px] font-600 uppercase tracking-[0.28em] text-oj-forest transition-all duration-500 hover:border-oj-forest hover:bg-oj-forest hover:text-oj-cream"
              >
                Find Your Ritual
              </Link>
            </div>
            {/* Stats row */}
            <div className="mt-16 flex gap-6 border-t border-oj-taupe/40 pt-8 sm:gap-8">
              {[
                { num: "100%", label: "Ayurvedic" },
                { num: "2.4L+", label: "Rituals Sold" },
                { num: "4.9★", label: "12k Reviews" },
              ].map((s, i) => (
                <div key={s.num} className="flex items-center gap-6 sm:gap-8">
                  {i > 0 && (
                    <div className="h-10 w-px bg-oj-taupe/50" />
                  )}
                  <div>
                    <div className="font-display text-[30px] font-400 leading-none text-oj-forest sm:text-[36px]">
                      {s.num}
                    </div>
                    <div className="mt-2 font-body text-[10px] uppercase tracking-[0.2em] text-oj-muted">
                      {s.label}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Reveal>
        </div>

        {/* Bottle side */}
        <div className="relative flex h-[min(72vh,640px)] items-center justify-center">
          {/* Glow orb */}
          <div
            aria-hidden="true"
            className="absolute h-[78%] aspect-square rounded-full"
            style={{
              background:
                "radial-gradient(circle at 40% 30%, #FFFFFF, #EFE7DA 55%, #E2D5C1)",
              boxShadow: "inset 0 0 90px rgba(48,40,32,0.08), 0 40px 80px -50px rgba(48,40,32,0.35)",
            }}
          />
          <p
            aria-hidden="true"
            className="absolute bottom-[6%] font-body text-[10px] uppercase tracking-[0.34em] text-oj-muted"
          >
            Niśā · Overnight Elixir
          </p>
          {/* Animated bottle */}
          <div className="relative oj-float z-10">
            <BottleIllustration
              accent="#302820"
              nameDisplay="Niśā"
              subtitleDisplay="Overnight Elixir"
              size="lg"
              dark
            />
          </div>
        </div>
      </section>

      {/* Trust strip appears immediately below the hero */}
      <TrustStripSection />
    </>
  );
}

/* ────────────────────────────── BEST SELLERS ───────────────────────────── */

async function BestSellersSection({ section }: { section: HomepageSection }) {
  const limit = Number(asRecord(section.config).limit) || 4;
  const products = await getBestSellers(limit);
  if (products.length === 0) return null;

  return (
    <section className="mx-auto max-w-7xl px-6 sm:px-8 lg:px-12 py-[clamp(72px,10vw,140px)]">
      <div className="mb-14 flex flex-wrap items-end justify-between gap-6">
        <div>
          <EyebrowLabel>The Icons</EyebrowLabel>
          <h2 className="font-display font-400 leading-[1.02] tracking-[-0.01em] text-oj-forest text-[clamp(34px,4.6vw,58px)]">
            {section.title || "Best-loved rituals"}
          </h2>
        </div>
        <Link
          href="/shop"
          className="font-body text-[11px] font-600 uppercase tracking-[0.24em] text-oj-forest border-b border-oj-gold/70 pb-1.5 transition-colors duration-300 hover:border-oj-forest hover:text-oj-gold-text"
        >
          View all products
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-12 sm:gap-x-6 lg:grid-cols-4 lg:gap-x-8">
        {products.map(toProductCard).map((p, i) => (
          <Reveal key={p.id} delay={i * 0.08}>
            <ProductCard product={p} priority={i < 2} />
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/* ─────────────────────── FEATURED COLLECTION ───────────────────────────── */

async function FeaturedCollectionSection({ section }: { section: HomepageSection }) {
  const slug = String(asRecord(section.config).collectionSlug ?? "");
  if (!slug) return null;
  const collection = await getCollectionWithProducts(slug);
  if (!collection || collection.products.length === 0) return null;

  const cards = (
    collection.products as unknown as Parameters<typeof toProductCard>[0][]
  ).map(toProductCard);

  return (
    <section className="mx-auto max-w-7xl px-6 sm:px-8 lg:px-12 py-[clamp(72px,10vw,140px)]">
      <SectionHeading
        title={section.title ?? collection.title}
        subtitle={section.subtitle}
      />
      <div className="grid grid-cols-2 gap-x-4 gap-y-12 sm:gap-x-6 lg:grid-cols-4 lg:gap-x-8">
        {cards.map((p, i) => (
          <Reveal key={p.id} delay={i * 0.08}>
            <ProductCard product={p} />
          </Reveal>
        ))}
      </div>
      {section.cta?.label && section.cta.href ? (
        <Reveal className="mt-16 text-center">
          <CtaLink cta={section.cta} />
        </Reveal>
      ) : null}
    </section>
  );
}

/* ─────────────────────────── CONCERNS GRID ─────────────────────────────── */

async function ConcernsGridSection({ section }: { section: HomepageSection }) {
  await connectDb();
  const concerns = await ConcernModel.find({ status: "published" })
    .sort({ order: 1 })
    .limit(6)
    .select("title slug intro")
    .lean();
  if (concerns.length === 0) return null;

  return (
    <section className="bg-oj-forest-deep text-oj-sand">
      <div className="mx-auto max-w-7xl px-6 sm:px-8 lg:px-12 py-[clamp(72px,10vw,140px)]">
        <div className="mb-16 text-center">
          <EyebrowLabel dark>Shop by Concern</EyebrowLabel>
          <h2 className="font-display font-400 leading-[1.02] tracking-[-0.01em] text-oj-cream text-[clamp(34px,4.6vw,58px)]">
            {section.title || "What does your hair need?"}
          </h2>
          {section.subtitle ? (
            <p className="mx-auto mt-6 max-w-xl font-body text-[15px] font-300 leading-[1.8] text-oj-sand/70">
              {section.subtitle}
            </p>
          ) : (
            <p className="mx-auto mt-6 max-w-xl font-body text-[15px] font-300 leading-[1.8] text-oj-sand/70">
              Select a concern and we will compose a targeted ritual for you.
            </p>
          )}
        </div>
        <div className="grid grid-cols-1 gap-px bg-oj-gold-light/15 sm:grid-cols-2 lg:grid-cols-3 sm:max-lg:[&>*:last-child:nth-child(odd)]:col-span-2 lg:[&>*:last-child:nth-child(3n+1)]:col-span-3 lg:[&>*:last-child:nth-child(3n+2)]:col-span-2">
          {concerns.map((c, i) => (
            <Reveal key={String(c._id)} delay={i * 0.06}>
              <Link
                href={`/concerns/${c.slug}`}
                className="group relative block h-full overflow-hidden bg-oj-forest-deep p-9 transition-colors duration-700 hover:bg-oj-forest lg:p-11"
              >
                <div className="font-display text-[40px] font-400 italic leading-none text-oj-gold-light/45 transition-colors duration-500 group-hover:text-oj-gold-light">
                  {String(i + 1).padStart(2, "0")}
                </div>
                <h3 className="mt-6 font-display text-[28px] font-400 text-oj-cream leading-snug">
                  {c.title}
                </h3>
                {c.intro ? (
                  <p className="mt-3 font-body text-[13.5px] font-300 leading-[1.8] text-oj-sand/65 line-clamp-2">
                    {c.intro}
                  </p>
                ) : null}
                <div className="mt-7 font-body text-[10.5px] font-600 uppercase tracking-[0.26em] text-oj-gold-light transition-transform duration-500 group-hover:translate-x-1">
                  View the ritual →
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ──────────────────────────── INGREDIENT TABS ──────────────────────────── */

async function IngredientStorySection({ section }: { section: HomepageSection }) {
  await connectDb();
  const ingredients = await IngredientModel.find({ status: "published" })
    .sort({ order: 1 })
    .limit(6)
    .select("name slug botanicalName story benefits seo")
    .lean();

  // Fallback: render static teaser if no ingredients in DB yet
  if (ingredients.length === 0) {
    return (
      <section className="bg-oj-forest-deep px-6 py-[clamp(72px,10vw,140px)] text-center">
        <Reveal className="mx-auto flex max-w-2xl flex-col items-center gap-6">
          <EyebrowLabel dark>Provenance</EyebrowLabel>
          <h2 className="font-display text-[clamp(34px,4.6vw,58px)] font-400 leading-[1.04] text-oj-cream">
            {section.title || "Potent by nature"}
          </h2>
          {section.subtitle ? (
            <p className="font-body text-[15px] font-300 leading-[1.8] text-oj-sand/75">
              {section.subtitle}
            </p>
          ) : null}
          <CtaLink cta={section.cta} dark />
        </Reveal>
      </section>
    );
  }

  const first = ingredients[0]!;
  const firstSanskritFact = first.seo?.keyFacts?.find(
    (f: { label: string; value: string }) => f.label.toLowerCase() === "sanskrit name"
  )?.value;
  const firstOriginFact = first.seo?.keyFacts?.find(
    (f: { label: string; value: string }) => f.label.toLowerCase() === "origin"
  )?.value;
  const firstSanskritName = firstSanskritFact || first.botanicalName || first.name;
  const firstOrigin = firstOriginFact || "Bengaluru, India";
  const firstShortBenefit = first.benefits[0] || first.story || "";

  return (
    <section className="mx-auto max-w-7xl px-6 sm:px-8 lg:px-12 py-[clamp(72px,10vw,140px)]">
      <div className="mb-16 text-center">
        <EyebrowLabel>The Apothecary</EyebrowLabel>
        <h2 className="font-display font-400 leading-[1.02] tracking-[-0.01em] text-oj-forest text-[clamp(34px,4.6vw,58px)]">
          {section.title || "Potent by nature"}
        </h2>
      </div>
      {/* Static featured ingredient — first one shown */}
      <div className="grid items-center gap-12 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
        {/* Left: Sanskrit name display */}
        <div
          className="relative flex aspect-square items-center justify-center overflow-hidden rounded-[2px]"
          style={{ background: "linear-gradient(150deg,#EFE7DA,#E2D5C1)" }}
        >
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(circle at 40% 35%, rgba(252,250,246,0.6), transparent 55%)",
            }}
          />
          <div className="relative text-center">
            <div
              className="font-display leading-[0.9] text-oj-forest"
              style={{
                fontSize: "clamp(60px,9vw,120px)",
                fontStyle: "italic",
              }}
            >
              {firstSanskritName}
            </div>
            <p className="mt-4 font-body text-[11px] uppercase tracking-[0.34em] text-oj-gold-text">
              {first.name}
            </p>
          </div>
        </div>
        {/* Right: list of ingredients as pills + info */}
        <div>
          <div className="mb-9 flex flex-wrap gap-2.5">
            {ingredients.map((ing, i) => {
              const active = i === 0;
              return (
                <Link
                  key={String(ing._id)}
                  href={`/ingredients/${ing.slug}`}
                  className={`rounded-full border px-5 py-2.5 font-body text-[11px] font-500 uppercase tracking-[0.14em] transition-all duration-500 ${
                    active
                      ? "border-oj-forest bg-oj-forest text-oj-cream"
                      : "border-oj-taupe/60 text-oj-forest hover:border-oj-forest"
                  }`}
                >
                  {ing.name}
                </Link>
              );
            })}
          </div>
          <h3 className="font-display text-[clamp(32px,3.6vw,44px)] font-400 leading-tight text-oj-forest">
            {first.name}
          </h3>
          <p className="mt-3 font-body text-[11px] uppercase tracking-[0.26em] text-oj-gold-text">
            {firstOrigin}
          </p>
          <p className="mt-6 max-w-[520px] font-body text-[15px] font-300 leading-[1.85] text-oj-ink/75">
            {firstShortBenefit}
          </p>
          <div className="mt-10 border-t border-oj-taupe/40 pt-8">
            <Link
              href="/ingredients"
              className="font-body text-[11px] font-600 uppercase tracking-[0.24em] text-oj-forest border-b border-oj-gold/70 pb-1.5 transition-colors duration-300 hover:border-oj-forest hover:text-oj-gold-text"
            >
              Explore all botanicals →
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ──────────────────────────── RITUAL STEPS ─────────────────────────────── */

function RitualStepsSection({ section }: { section: HomepageSection }) {
  const steps = asArray<{ title?: string; time?: string; desc?: string }>(
    asRecord(section.config).steps,
  );
  const defaultSteps = [
    { title: "Cleanse", time: "Weekly · 3 min", desc: "Open the scalp with a gentle Ayurvedic cleanser formulated to dissolve build-up without stripping oils." },
    { title: "Treat", time: "Weekly · 20 min", desc: "Apply the concentrated oil or serum directly to the scalp. Massage in upward circles to stimulate circulation." },
    { title: "Mask", time: "Bi-weekly · 30 min", desc: "Coat mid-lengths to ends with the hair masque. Cover and allow the botanicals to penetrate." },
    { title: "Protect", time: "Daily · 1 min", desc: "A few drops of elixir seals the cuticle, adds luminosity and guards against environmental stress." },
  ];
  const displaySteps = steps.length > 0 ? steps : defaultSteps;

  return (
    <section className="bg-white border-y border-oj-taupe/30">
      <div className="mx-auto max-w-7xl px-6 sm:px-8 lg:px-12 py-[clamp(72px,10vw,140px)]">
        <div className="mb-16 text-center">
          <EyebrowLabel>The Ritual</EyebrowLabel>
          <h2 className="font-display font-400 leading-[1.02] tracking-[-0.01em] text-oj-forest text-[clamp(34px,4.6vw,58px)]">
            {section.title || "Four steps to renewal"}
          </h2>
        </div>
        <div className="grid grid-cols-1 gap-12 sm:grid-cols-2 lg:grid-cols-4 lg:gap-10">
          {displaySteps.map((r, i) => (
            <Reveal key={i} delay={i * 0.1}>
              <div>
                {/* Step header */}
                <div className="mb-5 flex items-center gap-3.5">
                  <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full border border-oj-gold/60 font-display text-lg italic text-oj-gold-text">
                    {i + 1}
                  </div>
                  <div className="h-px flex-1 bg-gradient-to-r from-oj-gold/60 to-transparent" />
                </div>
                <h3 className="font-display text-[28px] font-400 text-oj-forest">
                  {r.title}
                </h3>
                {r.time ? (
                  <p className="mt-2 font-body text-[10.5px] uppercase tracking-[0.24em] text-oj-gold-text">
                    {r.time}
                  </p>
                ) : null}
                {r.desc ? (
                  <p className="mt-4 font-body text-[14px] font-300 leading-[1.8] text-oj-ink/75">
                    {r.desc}
                  </p>
                ) : null}
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ────────────────────────── TRANSFORMATION / RESULTS ───────────────────── */

function TransformationSection({ section }: { section: HomepageSection }) {
  return (
    <section className="mx-auto max-w-7xl px-6 sm:px-8 lg:px-12 py-[clamp(72px,10vw,140px)]">
      <div className="grid items-center gap-14 lg:grid-cols-[1.2fr_1fr] lg:gap-20">
        {/* Before/After visual */}
        <Reveal>
          <div className="relative overflow-hidden rounded-[2px] bg-oj-forest shadow-[0_40px_80px_-50px_rgba(35,29,23,0.5)]" style={{ aspectRatio: "16/11" }}>
            <div className="flex h-full">
              <div className="relative flex flex-1 items-end justify-center bg-gradient-to-br from-[#3a3128] to-[#241d16] pb-5">
                <span className="font-body text-[11px] uppercase tracking-[0.24em] text-oj-sand/60">
                  Before · Week 0
                </span>
              </div>
              <div className="relative flex flex-1 items-end justify-center bg-gradient-to-br from-[#4A3E31] to-oj-forest-deep pb-5">
                <span className="font-body text-[11px] uppercase tracking-[0.24em] text-oj-gold-light">
                  After · Week 12
                </span>
              </div>
            </div>
            {/* Divider */}
            <div className="absolute inset-y-0 left-1/2 w-px bg-oj-gold-light/80" />
            <div
              className="absolute left-1/2 top-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-oj-gold-light/60 bg-oj-forest-deep/80 text-oj-gold-light text-base backdrop-blur-sm"
            >
              ↔
            </div>
            <div className="absolute left-4 top-4 font-body text-[10px] uppercase tracking-[0.2em] text-oj-sand/40">
              [ transformation photography ]
            </div>
          </div>
        </Reveal>

        {/* Copy */}
        <Reveal delay={0.15}>
          <EyebrowLabel>Proven Results</EyebrowLabel>
          <h2 className="font-display font-400 leading-[1.04] tracking-[-0.01em] text-oj-forest text-[clamp(32px,4.2vw,52px)]">
            {section.title || "Visible density in twelve weeks"}
          </h2>
          <p className="mt-6 font-body text-[15px] font-300 leading-[1.85] text-oj-ink/75">
            {section.subtitle ||
              "In a consumer study of 240 participants using the Mūla ritual twice weekly."}
          </p>
          <div className="mt-10 flex gap-12 border-y border-oj-taupe/40 py-7">
            <div>
              <div className="font-display text-[46px] font-400 leading-none text-oj-forest">94%</div>
              <div className="mt-2 font-body text-[12px] text-oj-muted">saw reduced hair fall</div>
            </div>
            <div>
              <div className="font-display text-[46px] font-400 leading-none text-oj-forest">89%</div>
              <div className="mt-2 font-body text-[12px] text-oj-muted">reported stronger roots</div>
            </div>
          </div>
          <blockquote className="mt-9 border-l border-oj-gold pl-6">
            <p className="font-display text-[23px] italic leading-[1.45] text-oj-forest">
              &ldquo;For the first time in a decade my parting has filled in. It feels like a
              treatment, not a product.&rdquo;
            </p>
            <footer className="mt-4 font-body text-[10.5px] uppercase tracking-[0.24em] text-oj-muted">
              Ananya R. · Verified Ritual Member
            </footer>
          </blockquote>
        </Reveal>
      </div>
    </section>
  );
}

/* ──────────────────────────────── FOUNDER ───────────────────────────────── */

function FounderSection({ section }: { section: HomepageSection }) {
  const media = section.media[0];
  return (
    <section className="bg-oj-forest-deep text-oj-sand">
      <div className="mx-auto max-w-[1000px] px-6 sm:px-8 py-[clamp(80px,11vw,160px)] text-center">
        <EyebrowLabel dark>Our Story</EyebrowLabel>
        <Reveal>
          <blockquote className="font-display font-400 italic leading-[1.38] text-oj-cream text-[clamp(26px,3.4vw,42px)]">
            &ldquo;
            {section.body ||
              "I grew up watching my grandmother temper oils on a slow flame in Kerala. OJAS is that inheritance — the same botanicals, held to the standard of a modern laboratory."}
            &rdquo;
          </blockquote>
        </Reveal>
        <Reveal delay={0.15} className="mt-12 flex flex-col items-center gap-5">
          <div
            className="h-[72px] w-[72px] rounded-full border border-oj-gold-light/60 p-[3px]"
            style={{
              background: "linear-gradient(150deg, #4A3E31, #3E342A)",
            }}
          >
            {media ? (
              <Image
                src={media.url}
                alt={media.alt || "Founder"}
                width={70}
                height={70}
                className="h-full w-full rounded-full object-cover"
              />
            ) : null}
          </div>
          <div>
            <div className="font-display text-[24px] text-oj-cream">
              {section.title || "Dr. Meera Nair"}
            </div>
            <div className="mt-1.5 font-body text-[10.5px] uppercase tracking-[0.26em] text-oj-sand/60">
              Founder · Ayurvedic Physician
            </div>
          </div>
          <CtaLink cta={section.cta ?? { label: "Read the full story", href: "/about" }} dark />
        </Reveal>
      </div>
    </section>
  );
}

/* ─────────────────────────── WHY CHOOSE US ─────────────────────────────── */

function WhyChooseUsSection({ section }: { section: HomepageSection }) {
  const ojasList = asArray<string>(asRecord(section.config).ojasList);
  const otherList = asArray<string>(asRecord(section.config).otherList);

  const defaultOjas = [
    "Cold-pressed single-origin botanicals",
    "Clinically standardised actives",
    "Zero sulphates, parabens, silicones",
    "Small-batch, made to order",
    "30-day ritual guarantee",
  ];
  const defaultOther = [
    "Synthetic fragrances & colourants",
    "Diluted actives — no standardisation",
    "Hidden sulphates in cleansers",
    "Mass-manufactured, long shelf life",
    "Difficult returns process",
  ];

  const pros = ojasList.length > 0 ? ojasList : defaultOjas;
  const cons = otherList.length > 0 ? otherList : defaultOther;

  return (
    <section className="mx-auto max-w-7xl px-6 sm:px-8 lg:px-12 py-[clamp(72px,10vw,140px)]">
      <div className="mb-16 text-center">
        <EyebrowLabel>The Difference</EyebrowLabel>
        <h2 className="font-display font-400 leading-[1.02] tracking-[-0.01em] text-oj-forest text-[clamp(34px,4.6vw,58px)]">
          {section.title || "Why OJAS"}
        </h2>
      </div>
      <div className="mx-auto grid max-w-[940px] grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6">
        {/* OJAS column — dark */}
        <Reveal>
          <div className="h-full rounded-[2px] bg-oj-forest-deep p-9 text-oj-sand border border-oj-forest-deep lg:p-11">
            <div className="mb-7 font-display text-[28px] font-400 text-oj-cream">OJAS Atelier</div>
            {pros.map((row, i) => (
              <div
                key={i}
                className="flex items-center gap-3.5 border-b border-oj-gold-light/15 py-4 font-body text-[14px] font-300 last:border-b-0"
              >
                <span className="text-[11px] text-oj-gold-light">✦</span> {row}
              </div>
            ))}
          </div>
        </Reveal>
        {/* Ordinary column — light */}
        <Reveal delay={0.1}>
          <div className="h-full rounded-[2px] bg-white p-9 border border-oj-taupe/40 lg:p-11">
            <div className="mb-7 font-display text-[28px] font-400 text-oj-muted">
              Ordinary Haircare
            </div>
            {cons.map((row, i) => (
              <div
                key={i}
                className="flex items-center gap-3.5 border-b border-oj-taupe/30 py-4 font-body text-[14px] font-300 text-oj-muted last:border-b-0"
              >
                <span>—</span> {row}
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ─────────────────────────── TESTIMONIALS ──────────────────────────────── */

function TestimonialsSection({ section }: { section: HomepageSection }) {
  const quotes = asArray<{ text?: string; author?: string; meta?: string }>(
    asRecord(section.config).quotes,
  );
  if (quotes.length === 0) return null;

  return (
    <section className="bg-oj-sand/35 border-t border-oj-taupe/30">
      <div className="mx-auto max-w-7xl px-6 sm:px-8 lg:px-12 py-[clamp(72px,10vw,140px)]">
        <div className="mb-14 flex flex-wrap items-end justify-between gap-4">
          <div>
            <EyebrowLabel>Loved & Reviewed</EyebrowLabel>
            <h2 className="font-display font-400 leading-[1.02] tracking-[-0.01em] text-oj-forest text-[clamp(34px,4.6vw,58px)]">
              {section.title || "4.9 from 12,000 rituals"}
            </h2>
          </div>
        </div>
        <div className="grid gap-5 md:grid-cols-3 lg:gap-6">
          {quotes.map((q, i) => (
            <Reveal key={i} delay={i * 0.1}>
              <article className="oj-lift flex h-full flex-col gap-5 rounded-[2px] border border-oj-taupe/30 bg-white p-8 lg:p-10">
                <div className="text-[13px] text-oj-gold-text tracking-[4px]">★★★★★</div>
                <p className="font-display text-[22px] italic leading-[1.45] text-oj-forest">
                  {q.text}
                </p>
                <div className="mt-auto flex items-center gap-3 border-t border-oj-taupe/30 pt-6">
                  <div
                    className="h-9 w-9 rounded-full flex-shrink-0"
                    style={{ background: "linear-gradient(150deg,#EFE7DA,#D3C5B0)" }}
                  />
                  <div>
                    <div className="font-body text-[13px] font-600 tracking-[0.02em] text-oj-ink">{q.author}</div>
                    {q.meta ? (
                      <div className="font-body text-[11px] text-oj-muted">{q.meta}</div>
                    ) : null}
                  </div>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ──────────────────────────── NEWSLETTER ───────────────────────────────── */

function NewsletterSection({ section }: { section: HomepageSection }) {
  return (
    <section className="bg-oj-forest text-oj-sand">
      <div className="mx-auto max-w-[720px] px-6 sm:px-8 py-[clamp(72px,10vw,140px)] text-center">
        <EyebrowLabel dark>The Inner Circle</EyebrowLabel>
        <Reveal>
          <h2 className="font-display font-400 leading-[1.06] tracking-[-0.01em] text-oj-cream text-[clamp(32px,4.4vw,52px)]">
            {section.title || "Join for early access & ₹500 off your first ritual"}
          </h2>
        </Reveal>
        {section.subtitle ? (
          <p className="mt-6 font-body text-[15px] font-300 leading-[1.8] text-oj-sand/70">{section.subtitle}</p>
        ) : null}
        <Reveal delay={0.1} className="mt-10">
          <NewsletterForm source="homepage" dark />
        </Reveal>
        <p className="mt-5 font-body text-[11.5px] tracking-[0.02em] text-oj-sand/55">
          No noise. Only rituals, ingredients and the occasional invitation.
        </p>
      </div>
    </section>
  );
}

/* ─────────────────────────── SECTION ROUTER ────────────────────────────── */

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
    case "ingredient-tabs":
      return <IngredientStorySection section={section} />;
    case "concerns-grid":
      return <ConcernsGridSection section={section} />;
    case "ritual-steps":
      return <RitualStepsSection section={section} />;
    case "transformation":
      return <TransformationSection section={section} />;
    case "founder":
      return <FounderSection section={section} />;
    case "testimonials":
      return <TestimonialsSection section={section} />;
    case "newsletter":
      return <NewsletterSection section={section} />;
    default:
      return null;
  }
}
