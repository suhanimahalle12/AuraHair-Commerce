import { cache } from "react";
import { Types, type FilterQuery, type SortOrder } from "mongoose";
import { connectDb } from "@backend/lib/db";
import {
  AnnouncementModel,
  BlogPostModel,
  CollectionModel,
  ConcernModel,
  FaqModel,
  HomepageSectionModel,
  IngredientModel,
  PolicyPageModel,
  ProductModel,
  QAThreadModel,
  ReviewModel,
  SettingsModel,
  SystemPageSeoModel,
  HAIR_TYPES,
  PRODUCT_FORMATS,
  type HairType,
  type Product,
  type ProductFormat,
  type SystemPageKey,
} from "@backend/models";

/**
 * Server-side catalog data layer — every storefront read goes through here
 * (one query vocabulary, per-request deduping via React cache()).
 */

/* ----------------------------- store-wide data ----------------------------- */

export const getSettings = cache(async () => {
  await connectDb();
  return SettingsModel.findOne({ key: "store" }).lean();
});

export const getActiveAnnouncements = cache(async () => {
  await connectDb();
  const now = new Date();
  return AnnouncementModel.find({
    active: true,
    $and: [
      { $or: [{ startsAt: null }, { startsAt: { $lte: now } }] },
      { $or: [{ endsAt: null }, { endsAt: { $gte: now } }] },
    ],
  })
    .sort({ order: 1 })
    .lean();
});

export const getNavData = cache(async () => {
  await connectDb();
  const [collections, concerns] = await Promise.all([
    CollectionModel.find({ status: "published" }).sort({ order: 1 }).select("title slug").lean(),
    ConcernModel.find({ status: "published" }).sort({ order: 1 }).select("title slug").lean(),
  ]);
  return { collections, concerns };
});

export const getSystemPageSeo = cache(async (pageKey: SystemPageKey) => {
  await connectDb();
  const doc = await SystemPageSeoModel.findOne({ pageKey }).lean();
  return doc?.seo ?? null;
});

/* --------------------------------- homepage -------------------------------- */

export const getHomepageSections = cache(async () => {
  await connectDb();
  return HomepageSectionModel.find({ enabled: true }).sort({ order: 1 }).lean();
});

const CARD_FIELDS =
  "name slug format shortDescription images variants ratingAvg ratingCount minPricePaise soldCount";

export const getBestSellers = cache(async (limit: number) => {
  await connectDb();
  return ProductModel.find({ status: "active", deletedAt: null })
    .sort({ soldCount: -1 })
    .limit(limit)
    .select(CARD_FIELDS)
    .lean();
});

export const getCollectionWithProducts = cache(async (slug: string) => {
  await connectDb();
  return CollectionModel.findOne({ slug, status: "published" })
    .populate({
      path: "products",
      match: { status: "active", deletedAt: null },
      select: CARD_FIELDS,
    })
    .lean();
});

/* ------------------------------ card serialization ------------------------- */

/** Serializable product-card payload — safe to pass into client components. */
export interface ProductCardData {
  id: string;
  slug: string;
  name: string;
  format: string;
  shortDescription: string;
  image: { url: string; alt: string } | null;
  ratingAvg: number;
  ratingCount: number;
  minPricePaise: number;
  /** Default variant's compare-at (MRP) — strikethrough on cards when higher than price. */
  compareAtPricePaise: number | null;
  defaultSku: string | null;
  defaultVariantAvailable: boolean;
  variantCount: number;
  /** Per-variant snapshot for quick-view (bounded: products have ≤10 variants). */
  variants: { sku: string; label: string; pricePaise: number; available: boolean }[];
}

type LeanCardProduct = Pick<
  Product,
  | "slug"
  | "name"
  | "format"
  | "shortDescription"
  | "images"
  | "variants"
  | "ratingAvg"
  | "ratingCount"
  | "minPricePaise"
> & { _id: unknown };

export function toProductCard(product: LeanCardProduct): ProductCardData {
  const image = product.images[0] ?? null;
  const defaultVariant = product.variants.find((v) => v.isDefault) ?? product.variants[0] ?? null;
  // Derived field guard: documents written before the field existed (or via
  // raw updates that bypass save hooks) must never crash a page render.
  const minPricePaise =
    product.minPricePaise ??
    (product.variants.length ? Math.min(...product.variants.map((v) => v.pricePaise)) : 0);
  return {
    id: String(product._id),
    slug: product.slug,
    name: product.name,
    format: product.format,
    shortDescription: product.shortDescription ?? "",
    image: image ? { url: image.url, alt: image.alt || product.name } : null,
    ratingAvg: product.ratingAvg,
    ratingCount: product.ratingCount,
    minPricePaise,
    compareAtPricePaise: defaultVariant?.compareAtPricePaise ?? null,
    defaultSku: defaultVariant?.sku ?? null,
    defaultVariantAvailable: defaultVariant
      ? defaultVariant.stockOnHand - defaultVariant.stockReserved > 0
      : false,
    variantCount: product.variants.length,
    variants: product.variants.map((v) => ({
      sku: v.sku,
      label: v.label,
      pricePaise: v.pricePaise,
      available: v.stockOnHand - (v.stockReserved ?? 0) > 0,
    })),
  };
}

/* ---------------------------------- shop ----------------------------------- */

export const SHOP_SORTS = ["featured", "price-asc", "price-desc", "newest", "rating"] as const;
export type ShopSort = (typeof SHOP_SORTS)[number];

export const SHOP_PAGE_SIZE = 12;

export interface ShopFilters {
  format?: ProductFormat;
  hairType?: HairType;
  concernSlug?: string;
  ingredientSlug?: string;
  /** Whole rupees from the URL — converted to paise in the query. */
  minPriceRupees?: number;
  maxPriceRupees?: number;
  sort: ShopSort;
  page: number;
}

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/** Tolerant URL → filters parsing: junk values are dropped, never thrown on. */
export function parseShopFilters(params: SearchParams): ShopFilters {
  const format = first(params.format);
  const hairType = first(params.hairType);
  const sort = first(params.sort);
  const page = Number(first(params.page));
  const min = Number(first(params.minPrice));
  const max = Number(first(params.maxPrice));

  return {
    format: (PRODUCT_FORMATS as readonly string[]).includes(format ?? "")
      ? (format as ProductFormat)
      : undefined,
    hairType: (HAIR_TYPES as readonly string[]).includes(hairType ?? "")
      ? (hairType as HairType)
      : undefined,
    concernSlug: first(params.concern) || undefined,
    ingredientSlug: first(params.ingredient) || undefined,
    minPriceRupees: Number.isFinite(min) && min > 0 ? Math.floor(min) : undefined,
    maxPriceRupees: Number.isFinite(max) && max > 0 ? Math.floor(max) : undefined,
    sort: (SHOP_SORTS as readonly string[]).includes(sort ?? "") ? (sort as ShopSort) : "featured",
    page: Number.isInteger(page) && page >= 1 ? page : 1,
  };
}

export function buildShopQuery(
  filters: ShopFilters,
  resolved: { concernId?: Types.ObjectId; ingredientId?: Types.ObjectId },
): FilterQuery<Product> {
  const query: FilterQuery<Product> = { status: "active", deletedAt: null };
  if (filters.format) query.format = filters.format;
  if (filters.hairType && filters.hairType !== "all") query.hairTypes = filters.hairType;
  if (resolved.concernId) query.concerns = resolved.concernId;
  if (resolved.ingredientId) query.ingredients = resolved.ingredientId;
  if (filters.minPriceRupees !== undefined || filters.maxPriceRupees !== undefined) {
    query.minPricePaise = {
      ...(filters.minPriceRupees !== undefined ? { $gte: filters.minPriceRupees * 100 } : {}),
      ...(filters.maxPriceRupees !== undefined ? { $lte: filters.maxPriceRupees * 100 } : {}),
    };
  }
  return query;
}

export function shopSortSpec(sort: ShopSort): Record<string, SortOrder> {
  switch (sort) {
    case "price-asc":
      return { minPricePaise: 1 };
    case "price-desc":
      return { minPricePaise: -1 };
    case "newest":
      return { createdAt: -1 };
    case "rating":
      return { ratingAvg: -1, ratingCount: -1 };
    case "featured":
    default:
      return { soldCount: -1 };
  }
}

export const getShopPage = cache(async (filters: ShopFilters) => {
  await connectDb();

  const [concern, ingredient] = await Promise.all([
    filters.concernSlug
      ? ConcernModel.findOne({ slug: filters.concernSlug }).select("_id title slug").lean()
      : null,
    filters.ingredientSlug
      ? IngredientModel.findOne({ slug: filters.ingredientSlug }).select("_id name slug").lean()
      : null,
  ]);

  const query = buildShopQuery(filters, {
    concernId: concern?._id as Types.ObjectId | undefined,
    ingredientId: ingredient?._id as Types.ObjectId | undefined,
  });

  const [products, total, concernOptions, ingredientOptions] = await Promise.all([
    ProductModel.find(query)
      .sort(shopSortSpec(filters.sort))
      .skip((filters.page - 1) * SHOP_PAGE_SIZE)
      .limit(SHOP_PAGE_SIZE)
      .select(CARD_FIELDS)
      .lean(),
    ProductModel.countDocuments(query),
    ConcernModel.find({ status: "published" }).sort({ order: 1 }).select("title slug").lean(),
    IngredientModel.find({ status: "published" }).sort({ name: 1 }).select("name slug").lean(),
  ]);

  return {
    products,
    total,
    page: filters.page,
    pageCount: Math.max(1, Math.ceil(total / SHOP_PAGE_SIZE)),
    concernOptions,
    ingredientOptions,
  };
});

/* ----------------------------------- PDP ----------------------------------- */

export const getProductBySlug = cache(async (slug: string) => {
  await connectDb();
  return ProductModel.findOne({ slug, status: "active", deletedAt: null })
    .populate({ path: "ingredients", match: { status: "published" }, select: "name slug" })
    .populate({ path: "concerns", match: { status: "published" }, select: "title slug" })
    .populate({
      path: "relatedProducts",
      match: { status: "active", deletedAt: null },
      select: CARD_FIELDS,
    })
    .lean();
});

export const getProductReviews = cache(async (productId: string, limit = 20) => {
  await connectDb();
  return ReviewModel.find({ product: productId, status: { $in: ["approved", "featured"] } })
    .sort({ status: -1, createdAt: -1 }) // featured first, then newest
    .limit(limit)
    .lean();
});

export const getProductQA = cache(async (productId: string, limit = 10) => {
  await connectDb();
  return QAThreadModel.find({ product: productId, status: "published" })
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();
});

/* ----------------------- content pages (Phase 4) --------------------------- */

export const getCollections = cache(async () => {
  await connectDb();
  return CollectionModel.find({ status: "published" }).sort({ order: 1 }).lean();
});

export const getConcerns = cache(async () => {
  await connectDb();
  return ConcernModel.find({ status: "published" }).sort({ order: 1 }).lean();
});

export const getConcernWithProducts = cache(async (slug: string) => {
  await connectDb();
  return ConcernModel.findOne({ slug, status: "published" })
    .populate({
      path: "products",
      match: { status: "active", deletedAt: null },
      select: CARD_FIELDS,
    })
    .lean();
});

export const getIngredients = cache(async () => {
  await connectDb();
  return IngredientModel.find({ status: "published" }).sort({ name: 1 }).lean();
});

export const getIngredientWithProducts = cache(async (slug: string) => {
  await connectDb();
  const ingredient = await IngredientModel.findOne({ slug, status: "published" }).lean();
  if (!ingredient) return null;
  // Products that feature this ingredient (the authoritative direction).
  const products = await ProductModel.find({
    ingredients: ingredient._id,
    status: "active",
    deletedAt: null,
  })
    .sort({ soldCount: -1 })
    .select(CARD_FIELDS)
    .lean();
  return { ingredient, products };
});

export const JOURNAL_PAGE_SIZE = 9;

export const getJournalPage = cache(async (page: number) => {
  await connectDb();
  const filter = { status: "published", deletedAt: null } as const;
  const [posts, total] = await Promise.all([
    BlogPostModel.find(filter)
      .sort({ publishedAt: -1 })
      .skip((page - 1) * JOURNAL_PAGE_SIZE)
      .limit(JOURNAL_PAGE_SIZE)
      .select("title slug excerpt featuredImage author tags publishedAt")
      .lean(),
    BlogPostModel.countDocuments(filter),
  ]);
  return { posts, total, pageCount: Math.max(1, Math.ceil(total / JOURNAL_PAGE_SIZE)) };
});

export const getJournalPost = cache(async (slug: string) => {
  await connectDb();
  const post = await BlogPostModel.findOne({ slug, status: "published", deletedAt: null }).lean();
  if (!post) return null;
  const related = await BlogPostModel.find({
    _id: { $ne: post._id },
    status: "published",
    deletedAt: null,
    ...(post.tags.length ? { tags: { $in: post.tags } } : {}),
  })
    .sort({ publishedAt: -1 })
    .limit(3)
    .select("title slug excerpt publishedAt")
    .lean();
  return { post, related };
});

export const getFaqs = cache(async () => {
  await connectDb();
  return FaqModel.find({ status: "published" }).sort({ category: 1, order: 1 }).lean();
});

export const getPolicy = cache(async (slug: string) => {
  await connectDb();
  return PolicyPageModel.findOne({ slug }).lean();
});

/** Footer policy nav — every policy page the owner creates, no hardcoding. */
export const getPolicyLinks = cache(async () => {
  await connectDb();
  return PolicyPageModel.find({}).select("title slug").sort({ title: 1 }).lean();
});
