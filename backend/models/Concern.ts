import { Schema, type Types } from "mongoose";
import { ImageSchema, intValidator, SLUG_REGEX, type Image } from "@backend/models/common";
import { attachSlugSync, SeoAeoGeoSchema, type SeoAeoGeo } from "@backend/models/seoAeoGeo";
import { CONTENT_STATUSES, type ContentStatus } from "@backend/models/Collection";
import { getModel } from "@backend/models/registry";

/** Hair-concern landing pages: hair fall, dandruff, greying, dryness, thinning… (CLAUDE.md §3.5). */
export interface Concern {
  title: string;
  slug: string;
  intro?: string;
  content?: string; // CMS-edited educational rich text
  heroImage?: Image;
  products: Types.ObjectId[];
  order: number;
  status: ContentStatus;
  seo: SeoAeoGeo;
  createdAt: Date;
  updatedAt: Date;
}

const ConcernSchema = new Schema<Concern>(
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
    intro: { type: String, trim: true },
    content: { type: String },
    heroImage: { type: ImageSchema },
    products: { type: [{ type: Schema.Types.ObjectId, ref: "Product" }], default: [] },
    order: { type: Number, default: 0, validate: intValidator },
    status: { type: String, enum: CONTENT_STATUSES, default: "draft", index: true },
    seo: { type: SeoAeoGeoSchema, default: () => ({}) },
  },
  { timestamps: true },
);

attachSlugSync(ConcernSchema);

export const ConcernModel = getModel<Concern>("Concern", ConcernSchema);
