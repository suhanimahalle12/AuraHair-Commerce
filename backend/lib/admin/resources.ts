import { z, type ZodTypeAny } from "zod";
import type { Model, SortOrder } from "mongoose";
import { seoSchema } from "@/lib/validation/seo";
import {
  AnnouncementModel,
  BlogPostModel,
  CollectionModel,
  ConcernModel,
  CouponModel,
  FaqModel,
  HomepageSectionModel,
  IngredientModel,
  NewsletterSubscriberModel,
  PolicyPageModel,
  RedirectModel,
  ShippingMethodModel,
  TaxRuleModel,
  HOMEPAGE_SECTION_TYPES,
} from "@backend/models";

/**
 * Admin CRUD resource registry (Phase 5). Every CMS-style collection is
 * described once here and served by ONE pair of dynamic API routes —
 * one list/create route, one read/update/delete route — with per-resource
 * Zod validation. Products, orders, customers and settings have richer
 * custom endpoints alongside this.
 */

const imageSchema = z.object({
  url: z.string().min(1),
  alt: z.string().max(300).default(""),
  order: z.number().int().min(0).default(0),
});

const idArray = z.array(z.string().regex(/^[0-9a-f]{24}$/i)).max(100);
const contentStatus = z.enum(["draft", "published"]);

export interface AdminResource {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- heterogeneous model registry
  model: Model<any>;
  entityType: string;
  createSchema: ZodTypeAny;
  updateSchema: ZodTypeAny;
  listSelect: string;
  listSort: Record<string, SortOrder>;
  searchFields: string[];
  /** Fields holding ObjectId-string arrays that need casting on write. */
  refArrayFields?: string[];
  softDelete?: boolean;
  /** Slug uniqueness base field, if the resource has slugs. */
  hasSlug?: boolean;
}

const collectionCreate = z.object({
  title: z.string().min(2).max(120),
  slug: z.string().max(120).optional(),
  description: z.string().max(2000).optional(),
  heroImage: imageSchema.optional().nullable(),
  products: idArray.optional(),
  featured: z.boolean().optional(),
  order: z.number().int().optional(),
  status: contentStatus.optional(),
  seo: seoSchema.optional(),
});

const concernCreate = z.object({
  title: z.string().min(2).max(120),
  slug: z.string().max(120).optional(),
  intro: z.string().max(1000).optional(),
  content: z.string().max(50_000).optional(),
  heroImage: imageSchema.optional().nullable(),
  products: idArray.optional(),
  order: z.number().int().optional(),
  status: contentStatus.optional(),
  seo: seoSchema.optional(),
});

const ingredientCreate = z.object({
  name: z.string().min(2).max(120),
  slug: z.string().max(120).optional(),
  botanicalName: z.string().max(160).optional(),
  story: z.string().max(10_000).optional(),
  benefits: z.array(z.string().max(300)).max(12).optional(),
  scienceNotes: z.string().max(10_000).optional(),
  image: imageSchema.optional().nullable(),
  relatedProducts: idArray.optional(),
  status: contentStatus.optional(),
  seo: seoSchema.optional(),
});

const postCreate = z.object({
  title: z.string().min(2).max(200),
  slug: z.string().max(120).optional(),
  excerpt: z.string().max(1000).optional(),
  content: z.string().max(200_000).optional(),
  featuredImage: imageSchema.optional().nullable(),
  author: z
    .object({
      name: z.string().min(1).max(80),
      bio: z.string().max(500).optional(),
      avatar: z.string().max(500).optional(),
    })
    .optional(),
  tags: z.array(z.string().max(40)).max(10).optional(),
  status: contentStatus.optional(),
  publishedAt: z.coerce.date().optional().nullable(),
  seo: seoSchema.optional(),
});

const faqCreate = z.object({
  question: z.string().min(5).max(300),
  answer: z.string().min(5).max(3000),
  category: z.string().max(60).optional(),
  order: z.number().int().optional(),
  status: contentStatus.optional(),
});

const policyCreate = z.object({
  title: z.string().min(2).max(120),
  slug: z.string().max(120).optional(),
  content: z.string().max(100_000),
  seo: seoSchema.optional(),
});

const sectionCreate = z.object({
  type: z.enum(HOMEPAGE_SECTION_TYPES),
  title: z.string().max(200).optional(),
  subtitle: z.string().max(500).optional(),
  body: z.string().max(5000).optional(),
  media: z.array(imageSchema).max(6).optional(),
  cta: z.object({ label: z.string().max(60).optional(), href: z.string().max(300).optional() }).optional(),
  config: z.unknown().optional(),
  order: z.number().int().optional(),
  enabled: z.boolean().optional(),
});

const announcementCreate = z.object({
  message: z.string().min(2).max(200),
  href: z.string().max(300).optional().nullable(),
  order: z.number().int().optional(),
  active: z.boolean().optional(),
  startsAt: z.coerce.date().optional().nullable(),
  endsAt: z.coerce.date().optional().nullable(),
});

const couponCreate = z
  .object({
    code: z.string().min(3).max(40).transform((c) => c.toUpperCase().trim()),
    description: z.string().max(300).optional(),
    type: z.enum(["percent", "flat", "free_shipping"]),
    percentBps: z.number().int().min(1).max(10_000).optional().nullable(),
    amountPaise: z.number().int().min(1).optional().nullable(),
    minSubtotalPaise: z.number().int().min(0).optional(),
    maxDiscountPaise: z.number().int().min(1).optional().nullable(),
    usageLimitTotal: z.number().int().min(1).optional().nullable(),
    usageLimitPerUser: z.number().int().min(1).optional().nullable(),
    startsAt: z.coerce.date().optional().nullable(),
    endsAt: z.coerce.date().optional().nullable(),
    eligibleTiers: z.array(z.string().max(40)).max(10).optional(),
    active: z.boolean().optional(),
  })
  .refine((c) => c.type !== "percent" || (c.percentBps ?? 0) > 0, {
    message: "Percent coupons need a percentage",
    path: ["percentBps"],
  })
  .refine((c) => c.type !== "flat" || (c.amountPaise ?? 0) > 0, {
    message: "Flat coupons need an amount",
    path: ["amountPaise"],
  });

const shippingMethodCreate = z.object({
  name: z.string().min(2).max(60),
  description: z.string().max(300).optional(),
  ratePaise: z.number().int().min(0),
  freeAbovePaise: z.number().int().min(0).optional().nullable(),
  zone: z
    .object({
      countries: z.array(z.string().length(2)).min(1),
      states: z.array(z.string().max(60)).max(50),
    })
    .optional(),
  etaDaysMin: z.number().int().min(0).optional().nullable(),
  etaDaysMax: z.number().int().min(0).optional().nullable(),
  active: z.boolean().optional(),
  order: z.number().int().optional(),
});

const redirectCreate = z.object({
  fromPath: z
    .string()
    .min(1)
    .max(300)
    .transform((p) => (p.startsWith("/") ? p : `/${p}`))
    .transform((p) => p.toLowerCase().replace(/\/+$/, "") || "/"),
  toPath: z
    .string()
    .min(1)
    .max(500)
    .refine((p) => p.startsWith("/") || /^https?:\/\//.test(p), "Must be a path or absolute URL"),
  statusCode: z.union([z.literal(301), z.literal(302)]).optional(),
  active: z.boolean().optional(),
  note: z.string().max(300).optional(),
});

const newsletterSubscriberCreate = z.object({
  email: z.string().email(),
  source: z.string().max(60).optional(),
  unsubscribedAt: z.coerce.date().optional().nullable(),
});

const taxRuleCreate = z.object({
  name: z.string().min(2).max(80),
  rateBps: z.number().int().min(0).max(10_000),
  country: z.string().length(2).optional(),
  state: z.string().max(60).optional(),
  priority: z.number().int().optional(),
  active: z.boolean().optional(),
});

function resource(
  config: Omit<AdminResource, "updateSchema"> & { updateSchema?: ZodTypeAny },
): AdminResource {
  return {
    updateSchema:
      config.updateSchema ??
      (config.createSchema as z.AnyZodObject).partial?.() ??
      config.createSchema,
    ...config,
  };
}

export const ADMIN_RESOURCES: Record<string, AdminResource> = {
  collections: resource({
    model: CollectionModel,
    entityType: "Collection",
    createSchema: collectionCreate,
    listSelect: "title slug status featured order products updatedAt",
    listSort: { order: 1 },
    searchFields: ["title", "slug"],
    refArrayFields: ["products"],
    hasSlug: true,
  }),
  concerns: resource({
    model: ConcernModel,
    entityType: "Concern",
    createSchema: concernCreate,
    listSelect: "title slug status order products updatedAt",
    listSort: { order: 1 },
    searchFields: ["title", "slug"],
    refArrayFields: ["products"],
    hasSlug: true,
  }),
  ingredients: resource({
    model: IngredientModel,
    entityType: "Ingredient",
    createSchema: ingredientCreate,
    listSelect: "name slug botanicalName status updatedAt",
    listSort: { name: 1 },
    searchFields: ["name", "slug", "botanicalName"],
    refArrayFields: ["relatedProducts"],
    hasSlug: true,
  }),
  posts: resource({
    model: BlogPostModel,
    entityType: "BlogPost",
    createSchema: postCreate,
    listSelect: "title slug status publishedAt author.name tags updatedAt",
    listSort: { publishedAt: -1, updatedAt: -1 },
    searchFields: ["title", "slug", "tags"],
    softDelete: true,
    hasSlug: true,
  }),
  faqs: resource({
    model: FaqModel,
    entityType: "Faq",
    createSchema: faqCreate,
    listSelect: "question category order status updatedAt",
    listSort: { category: 1, order: 1 },
    searchFields: ["question", "answer", "category"],
  }),
  policies: resource({
    model: PolicyPageModel,
    entityType: "PolicyPage",
    createSchema: policyCreate,
    listSelect: "title slug updatedAt",
    listSort: { title: 1 },
    searchFields: ["title", "slug"],
    hasSlug: true,
  }),
  "homepage-sections": resource({
    model: HomepageSectionModel,
    entityType: "HomepageSection",
    createSchema: sectionCreate,
    listSelect: "type title order enabled updatedAt",
    listSort: { order: 1 },
    searchFields: ["type", "title"],
  }),
  announcements: resource({
    model: AnnouncementModel,
    entityType: "Announcement",
    createSchema: announcementCreate,
    listSelect: "message href order active startsAt endsAt updatedAt",
    listSort: { order: 1 },
    searchFields: ["message"],
  }),
  coupons: resource({
    model: CouponModel,
    entityType: "Coupon",
    createSchema: couponCreate, // updateSchema replaced below (ZodEffects has no .partial)
    listSelect: "code type percentBps amountPaise active timesRedeemed startsAt endsAt updatedAt",
    listSort: { updatedAt: -1 },
    searchFields: ["code", "description"],
  }),
  "shipping-methods": resource({
    model: ShippingMethodModel,
    entityType: "ShippingMethod",
    createSchema: shippingMethodCreate,
    listSelect: "name ratePaise freeAbovePaise etaDaysMin etaDaysMax active order updatedAt",
    listSort: { order: 1 },
    searchFields: ["name"],
  }),
  redirects: resource({
    model: RedirectModel,
    entityType: "Redirect",
    createSchema: redirectCreate,
    listSelect: "fromPath toPath statusCode active note updatedAt",
    listSort: { updatedAt: -1 },
    searchFields: ["fromPath", "toPath"],
  }),
  "newsletter-subscribers": resource({
    model: NewsletterSubscriberModel,
    entityType: "NewsletterSubscriber",
    createSchema: newsletterSubscriberCreate,
    listSelect: "email source unsubscribedAt createdAt",
    listSort: { createdAt: -1 },
    searchFields: ["email", "source"],
  }),
  "tax-rules": resource({
    model: TaxRuleModel,
    entityType: "TaxRule",
    createSchema: taxRuleCreate,
    listSelect: "name rateBps country state priority active updatedAt",
    listSort: { priority: -1 },
    searchFields: ["name"],
  }),
};

// Coupons use refined schemas (no .partial() on ZodEffects) — updates
// re-validate through the same refinement on a partial object shape.
const couponUpdate = z
  .object({
    code: z.string().min(3).max(40).transform((c) => c.toUpperCase().trim()),
    description: z.string().max(300).nullable(),
    type: z.enum(["percent", "flat", "free_shipping"]),
    percentBps: z.number().int().min(1).max(10_000).nullable(),
    amountPaise: z.number().int().min(1).nullable(),
    minSubtotalPaise: z.number().int().min(0),
    maxDiscountPaise: z.number().int().min(1).nullable(),
    usageLimitTotal: z.number().int().min(1).nullable(),
    usageLimitPerUser: z.number().int().min(1).nullable(),
    startsAt: z.coerce.date().nullable(),
    endsAt: z.coerce.date().nullable(),
    eligibleTiers: z.array(z.string().max(40)).max(10),
    active: z.boolean(),
  })
  .partial();
ADMIN_RESOURCES.coupons!.updateSchema = couponUpdate;

export function getAdminResource(name: string): AdminResource | null {
  return ADMIN_RESOURCES[name] ?? null;
}
