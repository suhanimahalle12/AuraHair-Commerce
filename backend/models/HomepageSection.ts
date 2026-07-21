import { Schema } from "mongoose";
import { ImageSchema, intValidator, type Image } from "@backend/models/common";
import { SeoAeoGeoSchema, type SeoAeoGeo } from "@backend/models/seoAeoGeo";
import { getModel } from "@backend/models/registry";

/** The orderable homepage bands (CLAUDE.md §3.1) — each admin-editable via CMS. */
export const HOMEPAGE_SECTION_TYPES = [
  "hero",
  "featured-collection",
  "best-sellers",
  "why-choose-us",
  "ingredient-story",
  "ingredient-tabs",
  "concerns-grid",
  "ritual-steps",
  "transformation",
  "founder",
  "press",
  "instagram",
  "testimonials",
  "newsletter",
] as const;
export type HomepageSectionType = (typeof HOMEPAGE_SECTION_TYPES)[number];

/**
 * Structured, orderable homepage content blocks. `config` carries the
 * per-type structured extras (e.g. which collection the featured band shows);
 * its shape is validated per type by Zod at the CMS API layer (Phase 5).
 */
export interface HomepageSection {
  type: HomepageSectionType;
  title?: string;
  subtitle?: string;
  body?: string;
  media: Image[];
  cta?: { label?: string; href?: string };
  config?: unknown;
  order: number;
  enabled: boolean;
  seo: SeoAeoGeo;
  createdAt: Date;
  updatedAt: Date;
}

const HomepageSectionSchema = new Schema<HomepageSection>(
  {
    type: { type: String, enum: HOMEPAGE_SECTION_TYPES, required: true, index: true },
    title: { type: String, trim: true },
    subtitle: { type: String, trim: true },
    body: { type: String },
    media: { type: [ImageSchema], default: [] },
    cta: {
      label: { type: String, trim: true },
      href: { type: String, trim: true },
    },
    config: { type: Schema.Types.Mixed },
    order: { type: Number, default: 0, validate: intValidator, index: true },
    enabled: { type: Boolean, default: true, index: true },
    seo: { type: SeoAeoGeoSchema, default: () => ({}) },
  },
  { timestamps: true },
);

export const HomepageSectionModel = getModel<HomepageSection>(
  "HomepageSection",
  HomepageSectionSchema,
);
