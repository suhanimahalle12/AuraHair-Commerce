import { Schema, type Types } from "mongoose";
import { ImageSchema, SLUG_REGEX, type Image } from "@backend/models/common";
import { attachSlugSync, SeoAeoGeoSchema, type SeoAeoGeo } from "@backend/models/seoAeoGeo";
import { CONTENT_STATUSES, type ContentStatus } from "@backend/models/Collection";
import { getModel } from "@backend/models/registry";

/** Ingredient library story pages: sourcing, benefits, science (CLAUDE.md §3.6). */
export interface Ingredient {
  name: string;
  slug: string;
  botanicalName?: string; // e.g. "Eclipta prostrata" for bhringraj
  story?: string; // sourcing/provenance narrative
  benefits: string[];
  scienceNotes?: string; // the science-backed evidence section
  image?: Image;
  relatedProducts: Types.ObjectId[];
  status: ContentStatus;
  seo: SeoAeoGeo;
  createdAt: Date;
  updatedAt: Date;
}

const IngredientSchema = new Schema<Ingredient>(
  {
    name: { type: String, required: true, trim: true },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: SLUG_REGEX,
      index: true,
    },
    botanicalName: { type: String, trim: true },
    story: { type: String },
    benefits: { type: [String], default: [] },
    scienceNotes: { type: String },
    image: { type: ImageSchema },
    relatedProducts: { type: [{ type: Schema.Types.ObjectId, ref: "Product" }], default: [] },
    status: { type: String, enum: CONTENT_STATUSES, default: "draft", index: true },
    seo: { type: SeoAeoGeoSchema, default: () => ({}) },
  },
  { timestamps: true },
);

attachSlugSync(IngredientSchema);

export const IngredientModel = getModel<Ingredient>("Ingredient", IngredientSchema);
