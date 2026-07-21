import { Schema, type Types } from "mongoose";
import { SLUG_REGEX } from "@backend/models/common";

/**
 * Universal SEO / AEO / GEO sub-document (CLAUDE.md §5) — the ONE reusable
 * schema embedded on every content-bearing collection and edited exclusively
 * through the admin SEO/AEO/GEO Control Center (§7A). Never copy these fields
 * into a collection directly; always embed this schema.
 *
 * Schemas here (and repo-wide) are explicitly typed and composed with .add()
 * in ≤10-field chunks — Mongoose's definition-checking generics grow
 * exponentially with per-object field count and OOM the TypeScript checker
 * beyond ~15 fields. See DECISIONS.md (Phase 0).
 */

export interface KeyFact {
  label: string;
  value: string;
}

export interface FaqEntry {
  question: string;
  answer: string;
}

export interface SeoAeoGeo {
  // Core SEO
  metaTitle?: string;
  metaDescription?: string;
  focusKeyword?: string;
  secondaryKeywords: string[];
  canonicalUrl?: string;
  slug?: string;
  noindex: boolean;
  nofollow: boolean;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  twitterCard: "summary" | "summary_large_image";
  twitterImage?: string;
  // Structured data
  schemaType?: string; // Product | Article | FAQPage | LocalBusiness | ...
  customJsonLd?: unknown; // advanced override, validated as JSON at the API layer
  // AEO — answer-engine optimization
  quickAnswer?: string;
  keyFacts: KeyFact[];
  faqEntries: FaqEntry[]; // emitted as FAQPage JSON-LD
  // GEO — generative engine optimization
  citationSummary?: string;
  entityLinks: string[]; // sameAs / authoritative outbound links
  lastFactCheckedAt?: Date; // required before Publish (enforced at the publish action)
  // Internal linking
  relatedPageIds: Types.ObjectId[];
  // Audit
  updatedBy?: Types.ObjectId;
  updatedAt?: Date;
}

const KeyFactSchema = new Schema<KeyFact>(
  {
    label: { type: String, required: true, trim: true },
    value: { type: String, required: true, trim: true },
  },
  { _id: false },
);

const FaqEntrySchema = new Schema<FaqEntry>(
  {
    question: { type: String, required: true, trim: true },
    answer: { type: String, required: true, trim: true },
  },
  { _id: false },
);

export const SeoAeoGeoSchema = new Schema<SeoAeoGeo>(
  {
    // Core SEO
    metaTitle: { type: String, trim: true, maxlength: 70 },
    metaDescription: { type: String, trim: true, maxlength: 170 },
    focusKeyword: { type: String, trim: true },
    secondaryKeywords: { type: [String], default: [] },
    canonicalUrl: { type: String, trim: true },
    slug: { type: String, trim: true, lowercase: true, match: SLUG_REGEX },
    noindex: { type: Boolean, default: false },
    nofollow: { type: Boolean, default: false },
  },
  { _id: false },
);

SeoAeoGeoSchema.add({
  ogTitle: { type: String, trim: true },
  ogDescription: { type: String, trim: true },
  ogImage: { type: String, trim: true },
  twitterCard: {
    type: String,
    enum: ["summary", "summary_large_image"],
    default: "summary_large_image",
  },
  twitterImage: { type: String, trim: true },
  // Structured data
  schemaType: { type: String, trim: true },
  customJsonLd: { type: Schema.Types.Mixed },
});

SeoAeoGeoSchema.add({
  // AEO
  quickAnswer: { type: String, trim: true, maxlength: 500 },
  keyFacts: { type: [KeyFactSchema], default: [] },
  faqEntries: { type: [FaqEntrySchema], default: [] },
  // GEO
  citationSummary: { type: String, trim: true },
  entityLinks: { type: [String], default: [] },
  lastFactCheckedAt: { type: Date },
  // Internal linking + audit
  relatedPageIds: { type: [Schema.Types.ObjectId], default: [] },
  updatedBy: { type: Schema.Types.ObjectId, ref: "User" },
  updatedAt: { type: Date },
});

/**
 * Keeps the routable `slug` on a parent document and the editable `seo.slug`
 * in sync (single effective source of truth). A Control Center edit to
 * seo.slug wins; otherwise the parent slug is mirrored into seo.slug.
 */
/** URL-safe slug from a human title: "Brahmi & Bhringraj Oil" → "brahmi-bhringraj-oil". */
export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "") // strip diacritics
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-+|-+$)/g, "")
    .slice(0, 120);
}

export function attachSlugSync(schema: Schema): void {
  schema.pre("validate", function (next) {
    const doc = this as unknown as {
      slug?: string;
      name?: string;
      title?: string;
      seo?: { slug?: string };
      isModified: (path: string) => boolean;
    };

    // Auto-generate when absent (admin creates rarely type slugs by hand).
    if (!doc.slug) {
      const source = doc.seo?.slug || doc.name || doc.title;
      if (source) doc.slug = doc.seo?.slug || slugify(source);
    }

    if (doc.seo) {
      if (doc.seo.slug && doc.isModified("seo.slug") && doc.seo.slug !== doc.slug) {
        doc.slug = doc.seo.slug;
      } else if (doc.slug && doc.slug !== doc.seo.slug) {
        doc.seo.slug = doc.slug;
      }
    }
    next();
  });
}
