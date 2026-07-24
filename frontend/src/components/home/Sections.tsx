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
      className={`font-body text-[11px] font-600 uppercase tracking-[0.28em] mb-4 ${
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
    <Reveal className="mb-12 flex flex-col items-center gap-4 text-center">
      {title ? (
        <h2
          className={`font-display font-500 leading-[1.02] text-[clamp(34px,4.5vw,56px)] ${
            dark ? "text-oj-sand" : "text-oj-forest"
          }`}
        >
          {title}
        </h2>
      ) : null}
      {subtitle ? (
        <p
          className={`max-w-xl font-body text-base font-300 leading-relaxed ${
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
      className={`inline-block border px-8 py-3.5 font-body text-[11px] font-600 uppercase tracking-[0.28em] transition-all duration-500 ${
        dark
          ? "border-oj-gold-light/50 text-oj-gold-light hover:border-oj-gold-light hover:bg-oj-gold-light hover:text-oj-forest-deep"
          : "border-oj-forest bg-oj-forest text-oj-sand oj-wipe hover:letter-spacing-[0.32em]"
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
    <section className="border-y border-oj-forest/10 bg-[#FBF8F1]">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-5 px-6 py-6">
        {TRUST_ITEMS.map((t) => (
          <div
            key={t.label}
            className="flex flex-1 min-w-[140px] items-center justify-center gap-3"
          >
            <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border border-oj-gold-light font-display text-sm text-oj-gold">
              {t.icon}
            </div>
            <span className="font-body text-[11px] font-500 uppercase tracking-[0.1em] text-oj-forest">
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
      <section className="relative mx-auto grid min-h-[calc(100vh-105px)] max-w-7xl items-center gap-10 px-6 py-10 lg:grid-cols-[1.05fr_0.95fr] ojHero">
        {/* Text side */}
        <div className="max-w-[560px]">
          <Reveal>
            <p className="mb-6 font-body text-[11px] font-600 uppercase tracking-[0.28em] text-oj-gold">
              Ayurvedic Haircare, Perfected
            </p>
            <h1 className="font-display font-500 leading-[0.98] tracking-[-0.01em] text-oj-forest text-[clamp(46px,6vw,84px)]">
              {section.title || "Ancient wisdom.\nModern ritual."}
            </h1>
            {section.subtitle ? (
              <p className="mt-7 max-w-[440px] font-body text-lg font-300 leading-[1.7] text-oj-ink/70">
                {section.subtitle}
              </p>
            ) : (
              <p className="mt-7 max-w-[440px] font-body text-lg font-300 leading-[1.7] text-oj-ink/70">
                Cold-pressed botanicals and clinically-guided actives, composed in small batches. A
                modern ritual rooted in five thousand years of Ayurveda.
              </p>
            )}
            <div className="mt-10 flex flex-wrap gap-4">
              <Link
                href="/shop"
                className="oj-wipe border border-oj-forest bg-oj-forest px-9 py-4 font-body text-[13px] font-600 uppercase tracking-[0.14em] text-oj-sand transition-all duration-500"
              >
                Explore the Collection
              </Link>
              <Link
                href="/concerns"
                className="border border-oj-forest/30 px-8 py-4 font-body text-[13px] font-600 uppercase tracking-[0.14em] text-oj-forest transition-all duration-300 hover:border-oj-forest hover:bg-oj-forest/5"
              >
                Find Your Ritual
              </Link>
            </div>
            {/* Stats row */}
            <div className="mt-14 flex gap-8">
              {[
                { num: "100%", label: "Ayurvedic" },
                { num: "2.4L+", label: "Rituals Sold" },
                { num: "4.9★", label: "12k Reviews" },
              ].map((s, i) => (
                <div key={s.num} className="flex items-center gap-8">
                  {i > 0 && (
                    <div className="h-10 w-px bg-oj-forest/15" />
                  )}
                  <div>
                    <div className="font-display text-[34px] leading-none text-oj-forest">
                      {s.num}
                    </div>
                    <div className="mt-1 font-body text-[11px] uppercase tracking-[0.12em] text-oj-ink/50">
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
                "radial-gradient(circle at 40% 30%, #EDE3CE, #DCCFAF)",
              boxShadow: "inset 0 0 80px rgba(31,59,46,0.12)",
            }}
          />
          <p
            aria-hidden="true"
            className="absolute bottom-[8%] font-body text-[10px] uppercase tracking-[0.3em] text-oj-ink/50"
          >
            Niśā · Overnight Elixir
          </p>
          {/* Animated bottle */}
          <div className="relative oj-float z-10">
            <BottleIllustration
              accent="#1F3B2E"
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
    <section className="mx-auto max-w-7xl px-6 py-[clamp(64px,9vw,120px)]">
      <div className="mb-13 flex flex-wrap items-end justify-between gap-4">
        <div>
          <EyebrowLabel>The Icons</EyebrowLabel>
          <h2 className="font-display font-500 leading-none text-oj-forest text-[clamp(34px,4.5vw,56px)]">
            {section.title || "Best-loved rituals"}
          </h2>
        </div>
        <Link
          href="/shop"
          className="font-body text-[13px] uppercase tracking-[0.1em] text-oj-forest border-b border-oj-gold pb-1 transition-colors hover:text-oj-gold"
        >
          View all products
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-4">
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
    <section className="mx-auto max-w-7xl px-6 py-[clamp(64px,9vw,120px)]">
      <SectionHeading
        title={section.title ?? collection.title}
        subtitle={section.subtitle}
      />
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
    <section className="bg-oj-forest text-oj-sand">
      <div className="mx-auto max-w-7xl px-6 py-[clamp(64px,9vw,120px)]">
        <div className="mb-14 text-center">
          <EyebrowLabel dark>Shop by Concern</EyebrowLabel>
          <h2 className="font-display font-500 leading-none text-oj-sand text-[clamp(34px,4.5vw,56px)]">
            {section.title || "What does your hair need?"}
          </h2>
          {section.subtitle ? (
            <p className="mt-5 font-body text-base font-300 text-oj-sand/70">
              {section.subtitle}
            </p>
          ) : (
            <p className="mt-5 font-body text-base font-300 text-oj-sand/70">
              Select a concern and we will compose a targeted ritual for you.
            </p>
          )}
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {concerns.map((c, i) => (
            <Reveal key={String(c._id)} delay={i * 0.06}>
              <Link
                href={`/concerns/${c.slug}`}
                className="group relative block overflow-hidden rounded-xl border border-oj-gold-light/28 bg-white/2 p-8 transition-all duration-500 hover:-translate-y-1 hover:border-oj-gold-light hover:bg-oj-gold-light/10"
              >
                <div className="font-display text-[44px] leading-none text-oj-gold-light/50">
                  {String(i + 1).padStart(2, "0")}
                </div>
                <h3 className="mt-3 font-display text-[28px] text-oj-sand leading-snug">
                  {c.title}
                </h3>
                {c.intro ? (
                  <p className="mt-2 font-body text-sm font-300 leading-relaxed text-oj-sand/60 line-clamp-2">
                    {c.intro}
                  </p>
                ) : null}
                <div className="mt-5 font-body text-[11px] font-600 uppercase tracking-[0.14em] text-oj-gold-light">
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
      <section className="bg-oj-forest px-6 py-24 text-center">
        <Reveal className="mx-auto flex max-w-2xl flex-col items-center gap-6">
          <EyebrowLabel dark>Provenance</EyebrowLabel>
          <h2 className="font-display text-4xl font-500 text-oj-sand">
            {section.title || "Potent by nature"}
          </h2>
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
    <section className="mx-auto max-w-7xl px-6 py-[clamp(64px,9vw,120px)]">
      <div className="mb-14 text-center">
        <EyebrowLabel>The Apothecary</EyebrowLabel>
        <h2 className="font-display font-500 leading-none text-oj-forest text-[clamp(34px,4.5vw,56px)]">
          {section.title || "Potent by nature"}
        </h2>
      </div>
      {/* Static featured ingredient — first one shown */}
      <div className="grid items-center gap-12 lg:grid-cols-[1fr_1.1fr]">
        {/* Left: Sanskrit name display */}
        <div
          className="relative flex aspect-square items-center justify-center overflow-hidden rounded-2xl"
          style={{ background: "linear-gradient(150deg,#EDE4D2,#DCCFAF)" }}
        >
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(circle at 40% 35%, rgba(251,248,241,0.6), transparent 55%)",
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
            <p className="mt-3 font-body text-[12px] uppercase tracking-[0.3em] text-oj-gold">
              {first.name}
            </p>
          </div>
        </div>
        {/* Right: list of ingredients as pills + info */}
        <div>
          <div className="mb-7 flex flex-wrap gap-2.5">
            {ingredients.map((ing, i) => {
              const active = i === 0;
              return (
                <Link
                  key={String(ing._id)}
                  href={`/ingredients/${ing.slug}`}
                  className={`rounded-full border px-4 py-2.5 font-body text-xs font-500 transition-all duration-300 ${
                    active
                      ? "border-oj-forest bg-oj-forest text-oj-sand"
                      : "border-oj-forest/20 text-oj-forest hover:border-oj-forest"
                  }`}
                >
                  {ing.name}
                </Link>
              );
            })}
          </div>
          <h3 className="font-display text-[38px] leading-tight text-oj-forest">
            {first.name}
          </h3>
          <p className="mt-2.5 font-body text-[12px] uppercase tracking-[0.16em] text-oj-gold">
            {firstOrigin}
          </p>
          <p className="mt-5 font-body text-base font-300 leading-[1.8] text-oj-ink/70">
            {firstShortBenefit}
          </p>
          <div className="mt-8 border-t border-oj-forest/14 pt-7">
            <Link
              href="/ingredients"
              className="font-body text-[13px] uppercase tracking-[0.1em] text-oj-forest border-b border-oj-gold pb-1 hover:text-oj-gold transition-colors"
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
    <section className="bg-[#FBF8F1] border-t border-oj-forest/10">
      <div className="mx-auto max-w-7xl px-6 py-[clamp(64px,9vw,120px)]">
        <div className="mb-16 text-center">
          <EyebrowLabel>The Ritual</EyebrowLabel>
          <h2 className="font-display font-500 leading-none text-oj-forest text-[clamp(34px,4.5vw,56px)]">
            {section.title || "Four steps to renewal"}
          </h2>
        </div>
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {displaySteps.map((r, i) => (
            <Reveal key={i} delay={i * 0.1}>
              <div>
                {/* Step header */}
                <div className="mb-5 flex items-center gap-3.5">
                  <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full border border-oj-gold-light font-display text-lg text-oj-gold">
                    {i + 1}
                  </div>
                  <div className="h-px flex-1 bg-gradient-to-r from-oj-gold-light to-transparent" />
                </div>
                <h3 className="font-display text-[26px] text-oj-forest">
                  {r.title}
                </h3>
                {r.time ? (
                  <p className="mt-1.5 font-body text-[11px] uppercase tracking-[0.14em] text-oj-gold">
                    {r.time}
                  </p>
                ) : null}
                {r.desc ? (
                  <p className="mt-3.5 font-body text-sm font-300 leading-[1.7] text-oj-ink/70">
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
    <section className="mx-auto max-w-7xl px-6 py-[clamp(64px,9vw,120px)]">
      <div className="grid items-center gap-14 lg:grid-cols-[1.2fr_1fr]">
        {/* Before/After visual */}
        <Reveal>
          <div className="relative overflow-hidden rounded-2xl bg-oj-forest" style={{ aspectRatio: "16/11" }}>
            <div className="flex h-full">
              <div className="relative flex flex-1 items-end justify-center bg-gradient-to-br from-[#3a3128] to-[#241d16] pb-5">
                <span className="font-body text-[11px] uppercase tracking-[0.24em] text-oj-sand/60">
                  Before · Week 0
                </span>
              </div>
              <div className="relative flex flex-1 items-end justify-center bg-gradient-to-br from-[#2E4034] to-oj-forest-deep pb-5">
                <span className="font-body text-[11px] uppercase tracking-[0.24em] text-oj-gold-light">
                  After · Week 12
                </span>
              </div>
            </div>
            {/* Divider */}
            <div className="absolute inset-y-0 left-1/2 w-0.5 bg-oj-gold-light" />
            <div
              className="absolute left-1/2 top-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-oj-gold-light text-oj-forest-deep text-lg"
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
          <h2 className="font-display font-500 leading-[1.02] text-oj-forest text-[clamp(32px,4vw,50px)]">
            {section.title || "Visible density in twelve weeks"}
          </h2>
          <p className="mt-5 font-body text-base font-300 leading-[1.8] text-oj-ink/70">
            {section.subtitle ||
              "In a consumer study of 240 participants using the Mūla ritual twice weekly."}
          </p>
          <div className="mt-8 flex gap-10">
            <div>
              <div className="font-display text-[44px] leading-none text-oj-forest">94%</div>
              <div className="mt-1 font-body text-xs text-oj-ink/50">saw reduced hair fall</div>
            </div>
            <div>
              <div className="font-display text-[44px] leading-none text-oj-forest">89%</div>
              <div className="mt-1 font-body text-xs text-oj-ink/50">reported stronger roots</div>
            </div>
          </div>
          <blockquote className="mt-9 border-l-2 border-oj-gold-light pl-5">
            <p className="font-display text-[22px] italic leading-[1.4] text-oj-forest">
              &ldquo;For the first time in a decade my parting has filled in. It feels like a
              treatment, not a product.&rdquo;
            </p>
            <footer className="mt-4 font-body text-[12px] uppercase tracking-[0.1em] text-oj-ink/50">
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
      <div className="mx-auto max-w-[1080px] px-6 py-[clamp(64px,9vw,130px)] text-center">
        <EyebrowLabel dark>Our Story</EyebrowLabel>
        <Reveal>
          <blockquote className="font-display font-400 leading-[1.34] text-oj-sand text-[clamp(26px,3.4vw,42px)]">
            &ldquo;
            {section.body ||
              "I grew up watching my grandmother temper oils on a slow flame in Kerala. OJAS is that inheritance — the same botanicals, held to the standard of a modern laboratory."}
            &rdquo;
          </blockquote>
        </Reveal>
        <Reveal delay={0.15} className="mt-10 flex flex-col items-center gap-4">
          <div
            className="h-[70px] w-[70px] rounded-full border border-oj-gold-light"
            style={{
              background: "linear-gradient(150deg, #2E4034, #3a463e)",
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
            <div className="font-display text-[22px] text-oj-sand">
              {section.title || "Dr. Meera Nair"}
            </div>
            <div className="mt-1 font-body text-[12px] uppercase tracking-[0.14em] text-oj-sand/50">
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
    <section className="mx-auto max-w-7xl px-6 py-[clamp(64px,9vw,120px)]">
      <div className="mb-14 text-center">
        <EyebrowLabel>The Difference</EyebrowLabel>
        <h2 className="font-display font-500 leading-none text-oj-forest text-[clamp(34px,4.5vw,56px)]">
          {section.title || "Why OJAS"}
        </h2>
      </div>
      <div className="mx-auto grid max-w-[900px] grid-cols-1 gap-6 sm:grid-cols-2">
        {/* OJAS column — dark */}
        <Reveal>
          <div className="rounded-2xl bg-oj-forest p-9 text-oj-sand border border-oj-forest">
            <div className="mb-6 font-display text-[26px] text-oj-sand">OJAS Atelier</div>
            {pros.map((row, i) => (
              <div
                key={i}
                className="flex items-center gap-3 border-b border-oj-gold-light/18 py-3.5 font-body text-sm"
              >
                <span className="text-oj-gold-light">✦</span> {row}
              </div>
            ))}
          </div>
        </Reveal>
        {/* Ordinary column — light */}
        <Reveal delay={0.1}>
          <div className="rounded-2xl bg-[#FBF8F1] p-9 border border-oj-forest/14">
            <div className="mb-6 font-display text-[26px] text-oj-ink/40">
              Ordinary Haircare
            </div>
            {cons.map((row, i) => (
              <div
                key={i}
                className="flex items-center gap-3 border-b border-oj-forest/10 py-3.5 font-body text-sm text-oj-ink/50"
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
    <section className="bg-[#FBF8F1] border-t border-oj-forest/10">
      <div className="mx-auto max-w-7xl px-6 py-[clamp(64px,9vw,120px)]">
        <div className="mb-13 flex flex-wrap items-end justify-between gap-4">
          <div>
            <EyebrowLabel>Loved & Reviewed</EyebrowLabel>
            <h2 className="font-display font-500 leading-none text-oj-forest text-[clamp(34px,4.5vw,56px)]">
              {section.title || "4.9 from 12,000 rituals"}
            </h2>
          </div>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {quotes.map((q, i) => (
            <Reveal key={i} delay={i * 0.1}>
              <article className="flex h-full flex-col gap-4 rounded-2xl border border-oj-forest/10 bg-oj-cream p-8">
                <div className="text-oj-gold-light tracking-[3px]">★★★★★</div>
                <p className="font-display text-[22px] leading-[1.4] text-oj-forest">
                  {q.text}
                </p>
                <div className="mt-auto flex items-center gap-3 border-t border-oj-forest/10 pt-5">
                  <div
                    className="h-9 w-9 rounded-full flex-shrink-0"
                    style={{ background: "linear-gradient(150deg,#EDE4D2,#cdbf9f)" }}
                  />
                  <div>
                    <div className="font-body text-sm font-600 text-oj-ink">{q.author}</div>
                    {q.meta ? (
                      <div className="font-body text-[11px] text-oj-ink/50">{q.meta}</div>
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
      <div className="mx-auto max-w-[720px] px-6 py-[clamp(56px,8vw,110px)] text-center">
        <EyebrowLabel dark>The Inner Circle</EyebrowLabel>
        <Reveal>
          <h2 className="font-display font-500 leading-[1.04] text-oj-sand text-[clamp(32px,4.4vw,52px)]">
            {section.title || "Join for early access & ₹500 off your first ritual"}
          </h2>
        </Reveal>
        {section.subtitle ? (
          <p className="mt-5 font-body text-base font-300 text-oj-sand/70">{section.subtitle}</p>
        ) : null}
        <Reveal delay={0.1} className="mt-9">
          <NewsletterForm source="homepage" dark />
        </Reveal>
        <p className="mt-4 font-body text-[12px] text-oj-sand/40">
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
