import { Schema } from "mongoose";
import { intValidator } from "@backend/models/common";
import { SeoAeoGeoSchema, type SeoAeoGeo } from "@backend/models/seoAeoGeo";
import { CONTENT_STATUSES, type ContentStatus } from "@backend/models/Collection";
import { getModel } from "@backend/models/registry";

/** Searchable, categorized, admin-editable FAQ entries (CLAUDE.md §3.17). */
export interface Faq {
  question: string;
  answer: string;
  category: string;
  order: number;
  status: ContentStatus;
  seo: SeoAeoGeo;
  createdAt: Date;
  updatedAt: Date;
}

const FaqSchema = new Schema<Faq>(
  {
    question: { type: String, required: true, trim: true },
    answer: { type: String, required: true, trim: true },
    category: { type: String, default: "General", trim: true, index: true },
    order: { type: Number, default: 0, validate: intValidator },
    status: { type: String, enum: CONTENT_STATUSES, default: "published", index: true },
    seo: { type: SeoAeoGeoSchema, default: () => ({}) },
  },
  { timestamps: true },
);

FaqSchema.index({ question: "text", answer: "text" });

export const FaqModel = getModel<Faq>("Faq", FaqSchema);
