import { Schema } from "mongoose";
import { SeoAeoGeoSchema, type SeoAeoGeo } from "@backend/models/seoAeoGeo";
import { getModel } from "@backend/models/registry";

/** System pages that carry their own SeoAeoGeo singleton (CLAUDE.md §7A page picker). */
export const SYSTEM_PAGE_KEYS = [
  "home",
  "shop",
  "cart",
  "checkout",
  "account",
  "search",
  "wishlist",
  "rewards",
  "track-order",
  "contact",
] as const;
export type SystemPageKey = (typeof SYSTEM_PAGE_KEYS)[number];

/** One document per system page — the SEO Control Center edits these directly. */
export interface SystemPageSeo {
  pageKey: SystemPageKey;
  seo: SeoAeoGeo;
  createdAt: Date;
  updatedAt: Date;
}

const SystemPageSeoSchema = new Schema<SystemPageSeo>(
  {
    pageKey: { type: String, enum: SYSTEM_PAGE_KEYS, required: true, unique: true },
    seo: { type: SeoAeoGeoSchema, default: () => ({}) },
  },
  { timestamps: true },
);

export const SystemPageSeoModel = getModel<SystemPageSeo>("SystemPageSeo", SystemPageSeoSchema);
