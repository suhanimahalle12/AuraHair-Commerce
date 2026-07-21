import { Schema, type Types } from "mongoose";
import { ImageSchema, intValidator, SLUG_REGEX, type Image } from "@backend/models/common";
import { attachSlugSync, SeoAeoGeoSchema, type SeoAeoGeo } from "@backend/models/seoAeoGeo";
import { getModel } from "@backend/models/registry";

export const CONTENT_STATUSES = ["draft", "published"] as const;
export type ContentStatus = (typeof CONTENT_STATUSES)[number];

/** Curated, admin-creatable collection landing pages (CLAUDE.md §3.4). */
export interface Collection {
  title: string;
  slug: string;
  description?: string;
  heroImage?: Image;
  products: Types.ObjectId[];
  featured: boolean; // eligible for the homepage featured-collection band
  order: number;
  status: ContentStatus;
  seo: SeoAeoGeo;
  createdAt: Date;
  updatedAt: Date;
}

const CollectionSchema = new Schema<Collection>(
  {
    title: { type: String, required: true, trim: true },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: SLUG_REGEX,
      index: true,
    },
    description: { type: String },
    heroImage: { type: ImageSchema },
    products: { type: [{ type: Schema.Types.ObjectId, ref: "Product" }], default: [] },
    featured: { type: Boolean, default: false },
    order: { type: Number, default: 0, validate: intValidator },
    status: { type: String, enum: CONTENT_STATUSES, default: "draft", index: true },
    seo: { type: SeoAeoGeoSchema, default: () => ({}) },
  },
  { timestamps: true },
);

attachSlugSync(CollectionSchema);

export const CollectionModel = getModel<Collection>("Collection", CollectionSchema);
