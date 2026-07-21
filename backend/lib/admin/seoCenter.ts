import { Types, type Model } from "mongoose";
import { connectDb } from "@backend/lib/db";
import {
  BlogPostModel,
  CollectionModel,
  ConcernModel,
  FaqModel,
  IngredientModel,
  PolicyPageModel,
  ProductModel,
  SystemPageSeoModel,
  UserModel,
  SYSTEM_PAGE_KEYS,
  type SystemPageKey,
} from "@backend/models";
import type { SeoAeoGeo } from "@backend/models/seoAeoGeo";
import type { SeoInput } from "@/lib/validation/seo";

/**
 * SEO/AEO/GEO Control Center service (CLAUDE.md §7A): one page registry that
 * lists every page on the site, computes the owner's green/amber/red
 * checklist, and loads/saves the SeoAeoGeo sub-document with the
 * fact-check-before-publish gate.
 */

export type SeoPageType =
  | "system"
  | "product"
  | "collection"
  | "concern"
  | "ingredient"
  | "post"
  | "faq"
  | "policy";

export interface ChecklistFlag {
  level: "red" | "amber";
  message: string;
}

export interface SeoPageSummary {
  type: SeoPageType;
  id: string;
  label: string;
  path: string;
  /** Parent document status shown next to the page name. */
  live: boolean;
  status: "green" | "amber" | "red";
  flags: ChecklistFlag[];
}

const STALE_FACT_CHECK_DAYS = 180;

export function computeChecklist(
  seo: Partial<SeoAeoGeo> | null | undefined,
  extras: { heroAltMissing?: boolean } = {},
): { status: "green" | "amber" | "red"; flags: ChecklistFlag[] } {
  const flags: ChecklistFlag[] = [];
  const s = seo ?? {};

  if (!s.metaTitle) flags.push({ level: "red", message: "Missing meta title" });
  else if (s.metaTitle.length > 70) flags.push({ level: "amber", message: "Meta title over 70 characters" });

  if (!s.metaDescription) flags.push({ level: "red", message: "Missing meta description" });
  else if (s.metaDescription.length > 160)
    flags.push({ level: "amber", message: "Meta description over 160 characters" });

  if (!s.quickAnswer) flags.push({ level: "amber", message: "Missing quick answer (AI visibility)" });
  if (!s.citationSummary) flags.push({ level: "amber", message: "Missing citation summary (AI citability)" });
  if (extras.heroAltMissing) flags.push({ level: "amber", message: "Hero image has no alt text" });

  if (!s.lastFactCheckedAt) {
    flags.push({ level: "red", message: "Never fact-checked — required before publish" });
  } else {
    const ageDays = (Date.now() - new Date(s.lastFactCheckedAt).getTime()) / 86_400_000;
    if (ageDays > STALE_FACT_CHECK_DAYS) {
      flags.push({ level: "amber", message: `Fact-check is ${Math.round(ageDays)} days old` });
    }
  }

  const status = flags.some((f) => f.level === "red")
    ? "red"
    : flags.length > 0
      ? "amber"
      : "green";
  return { status, flags };
}

const SYSTEM_PAGE_META: Record<SystemPageKey, { label: string; path: string }> = {
  home: { label: "Home", path: "/" },
  shop: { label: "Shop (PLP)", path: "/shop" },
  cart: { label: "Cart", path: "/cart" },
  checkout: { label: "Checkout", path: "/checkout" },
  account: { label: "Account", path: "/account" },
  search: { label: "Search", path: "/search" },
  wishlist: { label: "Wishlist", path: "/wishlist" },
  rewards: { label: "Rewards", path: "/rewards" },
  "track-order": { label: "Track Order", path: "/track-order" },
  contact: { label: "Contact", path: "/contact" },
};

interface EntityConfig {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- heterogeneous model registry
  model: Model<any>;
  labelField: string;
  pathFor: (doc: Record<string, unknown>) => string;
  liveWhen: (doc: Record<string, unknown>) => boolean;
  listFilter: Record<string, unknown>;
  entityType: string;
  hasHeroImage?: boolean;
}

const ENTITIES: Record<Exclude<SeoPageType, "system">, EntityConfig> = {
  product: {
    model: ProductModel,
    labelField: "name",
    pathFor: (d) => `/products/${d.slug}`,
    liveWhen: (d) => d.status === "active",
    listFilter: { deletedAt: null },
    entityType: "Product",
    hasHeroImage: true,
  },
  collection: {
    model: CollectionModel,
    labelField: "title",
    pathFor: (d) => `/collections/${d.slug}`,
    liveWhen: (d) => d.status === "published",
    listFilter: {},
    entityType: "Collection",
  },
  concern: {
    model: ConcernModel,
    labelField: "title",
    pathFor: (d) => `/concerns/${d.slug}`,
    liveWhen: (d) => d.status === "published",
    listFilter: {},
    entityType: "Concern",
  },
  ingredient: {
    model: IngredientModel,
    labelField: "name",
    pathFor: (d) => `/ingredients/${d.slug}`,
    liveWhen: (d) => d.status === "published",
    listFilter: {},
    entityType: "Ingredient",
  },
  post: {
    model: BlogPostModel,
    labelField: "title",
    pathFor: (d) => `/journal/${d.slug}`,
    liveWhen: (d) => d.status === "published",
    listFilter: { deletedAt: null },
    entityType: "BlogPost",
  },
  faq: {
    model: FaqModel,
    labelField: "question",
    pathFor: () => "/faq",
    liveWhen: (d) => d.status === "published",
    listFilter: {},
    entityType: "Faq",
  },
  policy: {
    model: PolicyPageModel,
    labelField: "title",
    pathFor: (d) => `/policies/${d.slug}`,
    liveWhen: () => true,
    listFilter: {},
    entityType: "PolicyPage",
  },
};

export async function listSeoPages(): Promise<Record<string, SeoPageSummary[]>> {
  await connectDb();

  const systemDocs = await SystemPageSeoModel.find({}).lean();
  const systemByKey = new Map(systemDocs.map((d) => [d.pageKey, d]));
  const system: SeoPageSummary[] = SYSTEM_PAGE_KEYS.map((key) => {
    const seo = systemByKey.get(key)?.seo;
    const check = computeChecklist(seo);
    return {
      type: "system" as const,
      id: key,
      label: SYSTEM_PAGE_META[key].label,
      path: SYSTEM_PAGE_META[key].path,
      live: true,
      ...check,
    };
  });

  const groups: Record<string, SeoPageSummary[]> = { system };
  for (const [type, config] of Object.entries(ENTITIES) as [Exclude<SeoPageType, "system">, EntityConfig][]) {
    const docs = await config.model
      .find(config.listFilter)
      .sort({ [config.labelField]: 1 })
      .limit(500)
      .select(`${config.labelField} slug status deletedAt seo images`)
      .lean();
    groups[type] = (docs as Record<string, unknown>[]).map((doc) => {
      const heroAltMissing =
        config.hasHeroImage && Array.isArray(doc.images) && doc.images.length > 0
          ? !(doc.images[0] as { alt?: string }).alt
          : false;
      const check = computeChecklist(doc.seo as Partial<SeoAeoGeo>, { heroAltMissing });
      return {
        type,
        id: String(doc._id),
        label: String(doc[config.labelField] ?? "Untitled"),
        path: config.pathFor(doc),
        live: config.liveWhen(doc),
        ...check,
      };
    });
  }
  return groups;
}

/** "Last updated by / at" accountability line (§7A Preview & Publish). */
async function updatedByEmail(seo: Partial<SeoAeoGeo> | undefined): Promise<string | null> {
  if (!seo?.updatedBy) return null;
  const user = await UserModel.findById(seo.updatedBy).select("email").lean();
  return user?.email ?? null;
}

export class SeoPageNotFound extends Error {}
export class PublishGateError extends Error {
  constructor() {
    super("Set the Last Fact-Checked date before publishing — generative engines weight freshness.");
  }
}

export async function loadSeoPage(type: SeoPageType, id: string) {
  await connectDb();
  if (type === "system") {
    if (!(SYSTEM_PAGE_KEYS as readonly string[]).includes(id)) throw new SeoPageNotFound();
    const doc =
      (await SystemPageSeoModel.findOne({ pageKey: id }).lean()) ??
      (await SystemPageSeoModel.create({ pageKey: id })).toObject();
    return {
      descriptor: {
        type,
        id,
        label: SYSTEM_PAGE_META[id as SystemPageKey].label,
        path: SYSTEM_PAGE_META[id as SystemPageKey].path,
        live: true,
        canPublish: false,
      },
      seo: doc.seo ?? {},
      updatedByEmail: await updatedByEmail(doc.seo),
    };
  }

  const config = ENTITIES[type];
  if (!config || !Types.ObjectId.isValid(id)) throw new SeoPageNotFound();
  const doc = (await config.model.findById(id).lean()) as Record<string, unknown> | null;
  if (!doc) throw new SeoPageNotFound();
  return {
    descriptor: {
      type,
      id,
      label: String(doc[config.labelField] ?? "Untitled"),
      path: config.pathFor(doc),
      live: config.liveWhen(doc),
      canPublish: type !== "policy", // policies are always live
    },
    seo: (doc.seo ?? {}) as Partial<SeoAeoGeo>,
    updatedByEmail: await updatedByEmail(doc.seo as Partial<SeoAeoGeo>),
  };
}

/**
 * Saves a page's SeoAeoGeo. `publish: true` also flips the parent document
 * live — gated on lastFactCheckedAt (CLAUDE.md §7A: required before Publish).
 */
export async function saveSeoPage(params: {
  type: SeoPageType;
  id: string;
  seo: SeoInput;
  publish?: boolean;
  actorId: string;
}): Promise<void> {
  await connectDb();
  const stamped = {
    ...params.seo,
    updatedBy: new Types.ObjectId(params.actorId),
    updatedAt: new Date(),
  };

  if (params.type === "system") {
    if (!(SYSTEM_PAGE_KEYS as readonly string[]).includes(params.id)) throw new SeoPageNotFound();
    const doc =
      (await SystemPageSeoModel.findOne({ pageKey: params.id })) ??
      new SystemPageSeoModel({ pageKey: params.id });
    doc.set({ seo: { ...doc.seo, ...stamped } });
    await doc.save();
    return;
  }

  const config = ENTITIES[params.type];
  if (!config || !Types.ObjectId.isValid(params.id)) throw new SeoPageNotFound();
  const doc = await config.model.findById(params.id);
  if (!doc) throw new SeoPageNotFound();

  const mergedSeo = { ...(doc.get("seo")?.toObject?.() ?? doc.get("seo") ?? {}), ...stamped };
  doc.set({ seo: mergedSeo });

  if (params.publish && !config.liveWhen(doc.toObject())) {
    if (!mergedSeo.lastFactCheckedAt) throw new PublishGateError();
    doc.set({ status: params.type === "product" ? "active" : "published" });
    if (params.type === "post" && !doc.get("publishedAt")) doc.set({ publishedAt: new Date() });
  }

  await doc.save();
}
