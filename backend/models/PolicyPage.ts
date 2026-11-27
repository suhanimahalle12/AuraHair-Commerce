import { Schema, type Types } from "mongoose";
import { SLUG_REGEX } from "@backend/models/common";
import { attachSlugSync, SeoAeoGeoSchema, type SeoAeoGeo } from "@backend/models/seoAeoGeo";
import { getModel } from "@backend/models/registry";

/** Privacy / Terms / Refund / Returns / Shipping — admin-editable rich text, never hardcoded HTML. */
export interface PolicyPage {
  title: string;
  slug: string;
  content: string; // rich HTML / markdown from the admin editor
  status: "published" | "draft";
  featuredImage?: string;
  author?: string;
  publishedAt?: Date;
  seo: SeoAeoGeo;
  updatedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const PolicyPageSchema = new Schema<PolicyPage>(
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
    content: { type: String, default: "" },
    status: { type: String, enum: ["published", "draft"], default: "published", index: true },
    featuredImage: { type: String, default: "" },
    author: { type: String, default: "OJAS Editorial Team" },
    publishedAt: { type: Date, default: Date.now },
    seo: { type: SeoAeoGeoSchema, default: () => ({}) },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

attachSlugSync(PolicyPageSchema);

export const PolicyPageModel = getModel<PolicyPage>("PolicyPage", PolicyPageSchema);
