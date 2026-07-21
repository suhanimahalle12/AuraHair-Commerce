import { connectDb } from "@backend/lib/db";
import { toProductCard, type ProductCardData } from "@/lib/catalog";
import { ConcernModel, ProductModel, type HairType, type Product } from "@backend/models";

/**
 * The Ritual quiz (CLAUDE.md §3.7): answers → a personalised regimen built
 * from the concern's curated products (falling back to best sellers), one
 * product per ritual role, filtered by hair type.
 */

export const SCALP_STATES = ["oily", "balanced", "dry", "flaky"] as const;
export type ScalpState = (typeof SCALP_STATES)[number];

export interface RitualAnswers {
  concernSlug: string;
  hairType: Exclude<HairType, "all">;
  scalpState: ScalpState;
}

export interface RitualStep {
  role: string;
  why: string;
  product: ProductCardData;
}

type Candidate = Pick<
  Product,
  | "slug"
  | "name"
  | "format"
  | "shortDescription"
  | "images"
  | "variants"
  | "ratingAvg"
  | "ratingCount"
  | "minPricePaise"
  | "hairTypes"
> & { _id: unknown };

const ROLE_COPY: Record<string, (s: ScalpState) => string> = {
  Treat: (s) =>
    s === "flaky"
      ? "Purifies the scalp first — nothing else works on congested ground."
      : "The pre-wash foundation: feeds the root where change begins.",
  Cleanse: () => "Lifts oil and city without stripping what your scalp built.",
  Repair: () => "Weekly reinforcement for the lengths you intend to keep.",
  Finish: () => "Seals the cuticle after every wash — light, silicone-free.",
};

function fits(candidate: Candidate, hairType: RitualAnswers["hairType"]): boolean {
  return candidate.hairTypes.includes("all") || candidate.hairTypes.includes(hairType);
}

/** Pure regimen assembly — unit-testable without a database. */
export function assembleRegimen(candidates: Candidate[], answers: RitualAnswers): RitualStep[] {
  const pool = candidates.filter((c) => fits(c, answers.hairType));
  const used = new Set<string>();

  function pick(role: string, formats: string[]): RitualStep | null {
    for (const format of formats) {
      const found = pool.find((c) => c.format === format && !used.has(c.slug));
      if (found) {
        used.add(found.slug);
        return { role, why: ROLE_COPY[role]?.(answers.scalpState) ?? "", product: toProductCard(found) };
      }
    }
    return null;
  }

  // A flaky scalp reorders the ritual: purification before nourishment.
  const treatFormats =
    answers.scalpState === "flaky"
      ? ["scalp-treatment", "serum", "oil"]
      : answers.scalpState === "oily"
        ? ["serum", "scalp-treatment", "oil"]
        : ["oil", "scalp-treatment", "serum"];

  const steps = [
    pick("Treat", treatFormats),
    pick("Cleanse", ["shampoo"]),
    pick("Repair", ["hair-mask"]),
    pick("Finish", ["serum"]),
  ];
  return steps.filter((s): s is RitualStep => s !== null);
}

export async function recommendRitual(answers: RitualAnswers): Promise<RitualStep[]> {
  await connectDb();
  const SELECT =
    "name slug format shortDescription images variants ratingAvg ratingCount minPricePaise hairTypes";

  const concern = await ConcernModel.findOne({ slug: answers.concernSlug, status: "published" })
    .populate({ path: "products", match: { status: "active", deletedAt: null }, select: SELECT })
    .lean();

  // For flaky scalps, dandruff-ritual products join the pool regardless of concern.
  const flakyExtras =
    answers.scalpState === "flaky" && answers.concernSlug !== "dandruff"
      ? await ConcernModel.findOne({ slug: "dandruff", status: "published" })
          .populate({ path: "products", match: { status: "active", deletedAt: null }, select: SELECT })
          .lean()
      : null;

  const fallback = await ProductModel.find({ status: "active", deletedAt: null })
    .sort({ soldCount: -1 })
    .select(SELECT)
    .lean();

  const seen = new Set<string>();
  const pool: Candidate[] = [];
  for (const p of [
    ...((flakyExtras?.products ?? []) as unknown as Candidate[]),
    ...((concern?.products ?? []) as unknown as Candidate[]),
    ...(fallback as unknown as Candidate[]),
  ]) {
    if (!seen.has(p.slug)) {
      seen.add(p.slug);
      pool.push(p);
    }
  }

  return assembleRegimen(pool, answers);
}
