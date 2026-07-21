import { Schema, type Types } from "mongoose";
import { ImageSchema, intValidator, SLUG_REGEX, type Image } from "@backend/models/common";
import { attachSlugSync, SeoAeoGeoSchema, type SeoAeoGeo } from "@backend/models/seoAeoGeo";
import { getModel } from "@backend/models/registry";

export const PRODUCT_FORMATS = [
  "oil",
  "shampoo",
  "serum",
  "scalp-treatment",
  "hair-mask",
] as const;
export type ProductFormat = (typeof PRODUCT_FORMATS)[number];

export const PRODUCT_STATUSES = ["draft", "active", "archived"] as const;
export type ProductStatus = (typeof PRODUCT_STATUSES)[number];

export const HAIR_TYPES = ["straight", "wavy", "curly", "coily", "all"] as const;
export type HairType = (typeof HAIR_TYPES)[number];

export interface ProductVariant {
  sku: string;
  label: string; // e.g. "100 ml"
  pricePaise: number;
  compareAtPricePaise?: number;
  stockOnHand: number;
  /** Reserved during checkout to prevent overselling (CLAUDE.md §8). */
  stockReserved: number;
  weightGrams?: number;
  isDefault: boolean;
}

export interface Product {
  name: string;
  slug: string;
  status: ProductStatus;
  format: ProductFormat;
  shortDescription?: string;
  description?: string; // rich HTML from the admin editor
  benefits: string[];
  howToUse?: string;
  /** Full on-label ingredient list (display copy). */
  fullIngredientsList?: string;
  /** Featured hero ingredients — power the Ingredients library cross-links. */
  ingredients: Types.ObjectId[];
  concerns: Types.ObjectId[];
  collections: Types.ObjectId[];
  hairTypes: HairType[];
  variants: ProductVariant[];
  images: Image[];
  subscription: { enabled: boolean; discountBps: number };
  relatedProducts: Types.ObjectId[];
  // Denormalized aggregates — maintained by review moderation (rating*) and
  // order confirmation (soldCount); never edited directly.
  ratingAvg: number;
  ratingCount: number;
  soldCount: number;
  /** Cheapest variant price — recomputed on every save; powers price sort/filter. */
  minPricePaise: number;
  seo: SeoAeoGeo;
  deletedAt: Date | null; // soft delete (CLAUDE.md §5)
  createdAt: Date;
  updatedAt: Date;
}

const VariantSchema = new Schema<ProductVariant>(
  {
    sku: { type: String, required: true, trim: true, uppercase: true },
    label: { type: String, required: true, trim: true },
    pricePaise: {
      type: Number,
      required: true,
      validate: intValidator,
      min: [200_000, "OJAS SKUs start at ₹2,000 (200000 paise) — see brand rules"],
    },
    compareAtPricePaise: { type: Number, validate: intValidator, min: 0 },
    stockOnHand: { type: Number, default: 0, validate: intValidator, min: 0 },
    stockReserved: { type: Number, default: 0, validate: intValidator, min: 0 },
    weightGrams: { type: Number, validate: intValidator, min: 0 },
    isDefault: { type: Boolean, default: false },
  },
  { _id: false },
);

const ProductSchema = new Schema<Product>(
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
    status: { type: String, enum: PRODUCT_STATUSES, default: "draft", index: true },
    format: { type: String, enum: PRODUCT_FORMATS, required: true, index: true },
    shortDescription: { type: String, trim: true },
    description: { type: String },
    benefits: { type: [String], default: [] },
    howToUse: { type: String },
  },
  { timestamps: true },
);

ProductSchema.add({
  fullIngredientsList: { type: String },
  ingredients: { type: [{ type: Schema.Types.ObjectId, ref: "Ingredient" }], default: [] },
  concerns: { type: [{ type: Schema.Types.ObjectId, ref: "Concern" }], default: [] },
  collections: { type: [{ type: Schema.Types.ObjectId, ref: "Collection" }], default: [] },
  hairTypes: { type: [String], enum: HAIR_TYPES, default: ["all"] },
  variants: {
    type: [VariantSchema],
    required: true,
    validate: [
      {
        validator: (v: unknown[]) => v.length >= 1,
        message: "A product needs at least one variant",
      },
      {
        validator: (v: { sku: string }[]) => new Set(v.map((x) => x.sku)).size === v.length,
        message: "Variant SKUs must be unique within a product",
      },
    ],
  },
  images: { type: [ImageSchema], default: [] },
  subscription: {
    enabled: { type: Boolean, default: false },
    discountBps: { type: Number, default: 0, validate: intValidator, min: 0, max: 5_000 },
  },
});

ProductSchema.add({
  relatedProducts: { type: [{ type: Schema.Types.ObjectId, ref: "Product" }], default: [] },
  ratingAvg: { type: Number, default: 0, min: 0, max: 5 },
  ratingCount: { type: Number, default: 0, validate: intValidator, min: 0 },
  soldCount: { type: Number, default: 0, validate: intValidator, min: 0 },
  minPricePaise: { type: Number, default: 0, validate: intValidator, min: 0, index: true },
  seo: { type: SeoAeoGeoSchema, default: () => ({}) },
  deletedAt: { type: Date, default: null, index: true },
});

attachSlugSync(ProductSchema);

// Derived pricing field — always recomputed, never trusted from input.
ProductSchema.pre("validate", function (next) {
  const variants = this.variants ?? [];
  this.minPricePaise = variants.length
    ? Math.min(...variants.map((v: { pricePaise: number }) => v.pricePaise))
    : 0;
  next();
});

// Cross-document SKU uniqueness (duplicates within one document are caught by
// the array validator above).
ProductSchema.index({ "variants.sku": 1 }, { unique: true });
// Best sellers and default catalog listing.
ProductSchema.index({ status: 1, deletedAt: 1, soldCount: -1 });
// Catalog search (swappable for Atlas Search later — see DECISIONS.md).
ProductSchema.index(
  { name: "text", shortDescription: "text", description: "text" },
  { weights: { name: 10, shortDescription: 4, description: 1 } },
);

export const ProductModel = getModel<Product>("Product", ProductSchema);
