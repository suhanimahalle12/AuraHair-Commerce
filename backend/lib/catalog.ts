import { cache } from "react";
import { Types, type FilterQuery, type SortOrder } from "mongoose";
import { connectDb } from "@backend/lib/db";
import {
  AnnouncementModel,
  BlogPostModel,
  CategoryModel,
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
  categorySlug?: string;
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
  const categorySlug = first(params.category) || first(params.categorySlug);
  const hairType = first(params.hairType);
  const sort = first(params.sort);
  const page = Number(first(params.page));
  const min = Number(first(params.minPrice));
  const max = Number(first(params.maxPrice));

  return {
    format: (PRODUCT_FORMATS as readonly string[]).includes(format ?? "")
      ? (format as ProductFormat)
      : undefined,
    categorySlug: categorySlug ? categorySlug.trim().toLowerCase() : undefined,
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

  if (filters.categorySlug) {
    const slug = filters.categorySlug.toLowerCase();
    if (slug === "hair-oils" || slug === "oil") query.format = "oil";
    else if (slug === "shampoo" || slug === "cleansers") query.format = "shampoo";
    else if (slug === "hair-serums" || slug === "serum" || slug === "serums") query.format = "serum";
    else if (slug === "scalp-care" || slug === "scalp-treatment") query.format = "scalp-treatment";
    else if (slug === "hair-masks" || slug === "hair-mask" || slug === "masques") query.format = "hair-mask";
    else {
      const cleanTerm = slug.replace(/-/g, " ");
      const rx = new RegExp(cleanTerm, "i");
      query.$or = [{ name: rx }, { shortDescription: rx }, { description: rx }];
    }
  }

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

  const [products, total, concernOptions, ingredientOptions, dbCategories] = await Promise.all([
    ProductModel.find(query)
      .sort(shopSortSpec(filters.sort))
      .skip((filters.page - 1) * SHOP_PAGE_SIZE)
      .limit(SHOP_PAGE_SIZE)
      .select(CARD_FIELDS)
      .lean(),
    ProductModel.countDocuments(query),
    ConcernModel.find({ status: "published" }).sort({ order: 1 }).select("title slug").lean(),
    IngredientModel.find({ status: "published" }).sort({ name: 1 }).select("name slug").lean(),
    CategoryModel.find({ status: "active" }).sort({ displayOrder: 1, name: 1 }).lean(),
  ]);

  // Compute real-time product count for each active category dynamically
  const categoriesWithCounts = await Promise.all(
    dbCategories.map(async (cat) => {
      const catQuery = buildShopQuery({ categorySlug: cat.slug, sort: "featured", page: 1 }, {});
      const count = await ProductModel.countDocuments(catQuery);
      return {
        _id: String(cat._id),
        name: cat.name,
        slug: cat.slug,
        image: cat.image ?? "",
        description: cat.description ?? "",
        featured: cat.featured ?? false,
        productCount: count,
      };
    })
  );

  return {
    products,
    total,
    page: filters.page,
    pageCount: Math.max(1, Math.ceil(total / SHOP_PAGE_SIZE)),
    concernOptions,
    ingredientOptions,
    categories: categoriesWithCounts,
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

const DEFAULT_SUPPORT_PAGES = [
  {
    title: "Privacy Policy",
    slug: "privacy",
    content:
      "<h2>What we collect</h2><p>We collect what running your account and orders requires: your name, email, delivery addresses, order history and — if you opt in — your ritual quiz answers. Payment card details never touch our servers; they are handled entirely by our payment providers (Razorpay/Stripe), who are PCI-DSS compliant.</p><h2>How we use it</h2><p>To fulfil orders, provide tracking, operate your rewards balance, and — only with your explicit opt-in — send occasional editorial email. We do not sell, rent or trade personal data with anyone, full stop.</p><h2>Cookies</h2><p>We use strictly-necessary cookies for sign-in and cart persistence, and privacy-respecting analytics that do not follow you across the web.</p><h2>Your rights</h2><p>Email care@ojas.in to export or permanently delete your data; both complete within 30 days.</p>",
    status: "published",
  },
  {
    title: "Terms of Service",
    slug: "terms",
    content:
      "<h2>The agreement</h2><p>Purchasing from ojas.in forms a contract governed by Indian law, under the jurisdiction of the courts of Bengaluru, Karnataka.</p><h2>Product claims</h2><p>Our products are cosmetic, not medicinal. Statements on this site describe traditional use and available research honestly, and are not a substitute for medical advice. Persistent scalp conditions deserve a dermatologist.</p><h2>Pricing & availability</h2><p>Prices include GST and may change without notice; the price at your moment of order is the one honoured. Small-batch production means occasional waitlists — we will never oversell stock we don't hold.</p><h2>Accounts</h2><p>You are responsible for your account credentials. We may suspend accounts engaged in fraud or resale abuse.</p>",
    status: "published",
  },
  {
    title: "Refund Policy",
    slug: "refund",
    content:
      "<h2>When refunds apply</h2><p>Full refunds are issued for: unopened returns within 15 days, opened returns within 30 days where a formula disagreed with you, orders lost in transit, and items arriving damaged (photograph within 48 hours of delivery).</p><h2>How refunds are paid</h2><p>Refunds return to your original payment method within 5–7 business days of our receiving the return. Cash-on-delivery orders are refunded to your bank account or as store credit, your choice.</p><h2>What we don't refund</h2><p>Return shipping for change-of-mind returns, and products past half-used regardless of window.</p>",
    status: "published",
  },
  {
    title: "Returns Policy",
    slug: "returns",
    content:
      "<h2>Starting a return</h2><p>Sign in, open the order, and choose 'Request return' — or email care@ojas.in with your order number. We arrange doorstep pickup in most pin codes; elsewhere we share a prepaid label.</p><h2>Conditions</h2><p>Unopened: 15 days, original seal intact. Opened: 30 days if the formula disagreed with your scalp or hair — we ask a sentence about what went wrong, purely to improve the formulas.</p><h2>Exchanges</h2><p>We exchange freely for a different size or formula within the same windows; the price difference is charged or refunded as applicable.</p>",
    status: "published",
  },
  {
    title: "Shipping Policy",
    slug: "shipping",
    content:
      "<h2>Where and how fast</h2><p>We ship across India. Standard: 2–4 business days to metros, 4–7 elsewhere, ₹150 (free above ₹3,000). Express: next business day to major metros for orders before 2 pm IST, ₹350.</p><h2>Dispatch</h2><p>Orders placed before 2 pm IST dispatch the same business day from our Bengaluru atelier. You receive tracking by email the moment the courier scans the parcel.</p><h2>Packaging</h2><p>Bottles travel in moulded recycled-paper cradles — no plastic fill. If anything arrives damaged, photograph it within 48 hours and we replace it without debate.</p>",
    status: "published",
  },
  {
    title: "Cancellation Policy",
    slug: "cancellation",
    content:
      "<h2>Order Cancellation Window</h2><p>Orders can be cancelled free of charge within 2 hours of placement or before dispatch confirmation. Once your order has dispatched from our atelier, it cannot be cancelled in transit, but can be returned upon delivery per our Refund Policy.</p><h2>How to Cancel</h2><p>To request a cancellation, visit your Account Dashboard or email care@ojas.in immediately with your order number.</p>",
    status: "published",
  },
  {
    title: "FAQ",
    slug: "faq",
    content:
      "<h2>Frequently Asked Questions</h2><p>Find answers to common questions about OJAS Ayurvedic rituals, cold-pressed botanicals, order tracking, shipping, and returns. Our customer care team is also available Monday to Saturday to assist you directly.</p>",
    status: "published",
  },
  {
    title: "Contact Us",
    slug: "contact",
    content:
      "<h2>Get in Touch with Our Atelier</h2><p>Whether you need personalized Ayurvedic haircare advice, assistance with an existing order, or wholesale inquiries, our team in Bengaluru is here to help.</p><p>Email: care@ojas.in<br />Hours: Monday–Saturday, 10:00–18:00 IST</p>",
    status: "published",
  },
  {
    title: "About Us",
    slug: "about",
    content:
      "<h2>The OJAS Story — Ayurvedic Atelier</h2><p>OJAS began when formulation chemist Meera Iyer brought her grandmother's traditional hair oil recipes into the laboratory. Discovering that industrial heat destroyed key phytonutrients, OJAS was born to marry cold-pressed botanical extraction with rigorous modern clinical standards.</p><h2>Our Craft</h2><p>Every batch is formulated in small quantities at our atelier in Bengaluru, using wild-harvested herbs including Bhringraj, Amla, Brahmi, and Hibiscus.</p>",
    status: "published",
  },
];

async function ensureDefaultPolicyPages(): Promise<void> {
  const count = await PolicyPageModel.countDocuments();
  if (count === 0) {
    for (const p of DEFAULT_SUPPORT_PAGES) {
      await PolicyPageModel.create({
        title: p.title,
        slug: p.slug,
        content: p.content,
        status: p.status as "published" | "draft",
        author: "OJAS Editorial Team",
        publishedAt: new Date(),
        seo: {
          metaTitle: `${p.title} | OJAS`,
          metaDescription: `${p.title} of OJAS — Ayurvedic Atelier.`,
          secondaryKeywords: [],
          schemaType: "WebPage",
        },
      });
    }
  }
}

export const getPolicy = cache(async (slug: string) => {
  await connectDb();
  await ensureDefaultPolicyPages();
  const cleanSlug = slug.toLowerCase().trim();
  return PolicyPageModel.findOne({
    $or: [
      { slug: cleanSlug },
      { slug: cleanSlug.replace(/-policy$/, "") },
      { slug: `${cleanSlug}-policy` },
      { slug: cleanSlug.replace(/-conditions$/, "") },
      { slug: `${cleanSlug}-conditions` },
    ],
    status: "published",
  }).lean();
});

/** Footer policy nav — every published support page created in CMS, no hardcoding. */
export const getPolicyLinks = cache(async () => {
  await connectDb();
  await ensureDefaultPolicyPages();
  return PolicyPageModel.find({ status: "published" }).select("title slug").sort({ createdAt: 1 }).lean();
});
