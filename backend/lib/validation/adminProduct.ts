import { z } from "zod";
import { seoSchema } from "@/lib/validation/seo";
import { HAIR_TYPES, PRODUCT_FORMATS } from "@backend/models/Product";

const variantSchema = z.object({
  sku: z.string().min(3).max(40).transform((s) => s.toUpperCase().trim()),
  label: z.string().min(1).max(60),
  pricePaise: z.number().int().min(1),
  compareAtPricePaise: z.number().int().min(1).optional().nullable(),
  stockOnHand: z.number().int().min(0),
  weightGrams: z.number().int().min(0).optional(),
  isDefault: z.boolean().optional(),
});

const imageSchema = z.object({
  url: z.string().min(1),
  alt: z.string().max(300).default(""),
  order: z.number().int().min(0).default(0),
});

const idArray = z.array(z.string().regex(/^[0-9a-f]{24}$/i)).max(100);

export const adminProductSchema = z.object({
  name: z.string().min(2).max(160),
  slug: z.string().max(120).optional(),
  status: z.enum(["draft", "active", "archived"]).optional(),
  format: z.enum(PRODUCT_FORMATS),
  shortDescription: z.string().max(500).optional(),
  description: z.string().max(50_000).optional(),
  benefits: z.array(z.string().max(300)).max(10).optional(),
  howToUse: z.string().max(3000).optional(),
  fullIngredientsList: z.string().max(5000).optional(),
  hairTypes: z.array(z.enum(HAIR_TYPES)).min(1).optional(),
  ingredients: idArray.optional(),
  concerns: idArray.optional(),
  collections: idArray.optional(),
  relatedProducts: idArray.optional(),
  variants: z.array(variantSchema).min(1).max(10),
  images: z.array(imageSchema).max(10).optional(),
  subscription: z
    .object({ enabled: z.boolean(), discountBps: z.number().int().min(0).max(5000) })
    .optional(),
  seo: seoSchema.optional(),
});

export const adminProductUpdateSchema = adminProductSchema.partial();
export type AdminProductInput = z.infer<typeof adminProductSchema>;
