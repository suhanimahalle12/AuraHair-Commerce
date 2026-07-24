/* eslint-disable no-console -- standalone CLI script, console is its UI */
/**
 * OJAS database seed (CLAUDE.md Phase 1).
 *
 * Idempotent: documents are upserted by natural key (slug/email/code/key),
 * so re-running refreshes content without duplicating it.
 *
 *   npm run seed            # upsert demo data
 *   npm run seed:reset      # DROP the database first, then seed (dev only)
 *
 * Every content document is seeded with a populated SeoAeoGeo block so the
 * SEO/AEO/GEO Control Center is never empty on first run.
 */
import { existsSync } from "node:fs";
import { setServers } from "node:dns";
import path from "node:path";
import mongoose, { type Model } from "mongoose";
import { hashPassword } from "@/lib/auth/passwords";
import {
  AnnouncementModel,
  BlogPostModel,
  CollectionModel,
  ConcernModel,
  CouponModel,
  FaqModel,
  HomepageSectionModel,
  IngredientModel,
  LoyaltyAccountModel,
  PolicyPageModel,
  ProductModel,
  ReviewModel,
  SettingsModel,
  ShippingMethodModel,
  SystemPageSeoModel,
  TaxRuleModel,
  UserModel,
  type HomepageSectionType,
} from "@backend/models";
import { ingredients } from "./data/ingredients";
import { concerns } from "./data/concerns";
import { products } from "./data/products";
import { announcements, blogPosts, collections, faqs, homepageSections, policies } from "./data/content";
import { coupons, settingsSeed, shippingMethods, systemPageSeo, taxRules } from "./data/commerce";

function loadEnv(): void {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (existsSync(envPath)) process.loadEnvFile(envPath);
}

/** Find by natural key; update + save (runs validators and slug-sync hooks). */
async function upsert<T>(model: Model<T>, filter: Record<string, unknown>, data: Record<string, unknown>) {
  const existing = await model.findOne(filter);
  if (existing) {
    existing.set(data);
    await existing.save();
    return existing;
  }
  return model.create({ ...filter, ...data } as T);
}

async function main() {
  try {
    setServers(["8.8.8.8", "8.8.4.4"]);
  } catch {}
  loadEnv();
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set — see .env.example");

  const reset = process.argv.includes("--reset");
  if (reset && process.env.NODE_ENV === "production") {
    throw new Error("--reset is disabled in production");
  }

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 2_000 });
  } catch {
    console.log("[seed] Local MongoDB server not detected. Starting embedded database server...");
    const { MongoMemoryServer } = await import("mongodb-memory-server");
    const { mkdirSync, rmSync, existsSync } = await import("node:fs");
    const dbPath = path.resolve(process.cwd(), ".mongo-data");
    try {
      mkdirSync(dbPath, { recursive: true });
      const lockFile = path.resolve(dbPath, "mongod.lock");
      if (existsSync(lockFile)) {
        try { rmSync(lockFile, { force: true }); } catch {}
      }
    } catch {}
    const server = await MongoMemoryServer.create({
      instance: { port: 27017, dbName: "ojas", dbPath, storageEngine: "wiredTiger", launchTimeout: 60000 },
    });
    await mongoose.connect(server.getUri("ojas"));
  }
  console.log(`[seed] connected to ${mongoose.connection.name}`);

  if (reset) {
    await mongoose.connection.dropDatabase();
    console.log("[seed] database dropped (--reset)");
  }

  // --- Users + loyalty ------------------------------------------------------
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || "OjasOwner!2026";
  const customerPassword = process.env.SEED_CUSTOMER_PASSWORD || "OjasCustomer!2026";

  const owner = await upsert(
    UserModel,
    { email: "admin@ojas.in" },
    {
      name: "Meera Iyer",
      role: "admin",
      passwordHash: await hashPassword(adminPassword),
      emailVerifiedAt: new Date(),
    },
  );
  const customer = await upsert(
    UserModel,
    { email: "customer@ojas.in" },
    {
      name: "Asha Rao",
      role: "client",
      passwordHash: await hashPassword(customerPassword),
      emailVerifiedAt: new Date(),
      marketingOptIn: true,
    },
  );
  for (const user of [owner, customer]) {
    await LoyaltyAccountModel.updateOne(
      { user: user._id },
      { $setOnInsert: { user: user._id, tier: "initiate" } },
      { upsert: true },
    );
  }
  console.log("[seed] users: admin admin@ojas.in, client customer@ojas.in");

  // --- Ingredients ----------------------------------------------------------
  const ingredientIds = new Map<string, mongoose.Types.ObjectId>();
  for (const ing of ingredients) {
    const doc = await upsert(
      IngredientModel,
      { slug: ing.slug },
      {
        name: ing.name,
        botanicalName: ing.botanicalName,
        story: ing.story,
        benefits: ing.benefits,
        scienceNotes: ing.scienceNotes,
        status: "published",
        seo: ing.seo,
      },
    );
    ingredientIds.set(ing.slug, doc._id as mongoose.Types.ObjectId);
  }
  console.log(`[seed] ingredients: ${ingredients.length}`);

  // --- Concerns (products linked after products exist) -----------------------
  const concernIds = new Map<string, mongoose.Types.ObjectId>();
  for (const c of concerns) {
    const doc = await upsert(
      ConcernModel,
      { slug: c.slug },
      { title: c.title, intro: c.intro, content: c.content, order: c.order, status: "published", seo: c.seo },
    );
    concernIds.set(c.slug, doc._id as mongoose.Types.ObjectId);
  }
  console.log(`[seed] concerns: ${concerns.length}`);

  // --- Collections (products linked after products exist) --------------------
  const collectionIds = new Map<string, mongoose.Types.ObjectId>();
  for (const col of collections) {
    const doc = await upsert(
      CollectionModel,
      { slug: col.slug },
      {
        title: col.title,
        description: col.description,
        featured: col.featured,
        order: col.order,
        status: "published",
        seo: col.seo,
      },
    );
    collectionIds.set(col.slug, doc._id as mongoose.Types.ObjectId);
  }
  console.log(`[seed] collections: ${collections.length}`);

  // --- Products ---------------------------------------------------------------
  const productIds = new Map<string, mongoose.Types.ObjectId>();
  for (const p of products) {
    const doc = await upsert(
      ProductModel,
      { slug: p.slug },
      {
        name: p.name,
        status: "active",
        format: p.format,
        shortDescription: p.shortDescription,
        description: p.description,
        benefits: p.benefits,
        howToUse: p.howToUse,
        fullIngredientsList: p.fullIngredientsList,
        hairTypes: p.hairTypes,
        ingredients: p.ingredientSlugs.map((s) => ingredientIds.get(s)).filter(Boolean),
        concerns: p.concernSlugs.map((s) => concernIds.get(s)).filter(Boolean),
        collections: p.collectionSlugs.map((s) => collectionIds.get(s)).filter(Boolean),
        variants: p.variants,
        images: [
          {
            url: `/images/products/${p.slug}.svg`,
            alt: `${p.name} — OJAS ${p.format.replace("-", " ")}`,
            order: 0,
          },
        ],
        subscription: p.subscription,
        soldCount: p.soldCount,
        seo: p.seo,
        deletedAt: null,
      },
    );
    productIds.set(p.slug, doc._id as mongoose.Types.ObjectId);
  }
  console.log(`[seed] products: ${products.length}`);

  // --- Link products back onto concerns and collections ----------------------
  for (const c of concerns) {
    await ConcernModel.updateOne(
      { slug: c.slug },
      { $set: { products: c.productSlugs.map((s) => productIds.get(s)).filter(Boolean) } },
    );
  }
  for (const col of collections) {
    await CollectionModel.updateOne(
      { slug: col.slug },
      { $set: { products: col.productSlugs.map((s) => productIds.get(s)).filter(Boolean) } },
    );
  }
  // Related products: siblings from the first shared collection.
  for (const p of products) {
    const siblings = collections
      .filter((col) => p.collectionSlugs.includes(col.slug))
      .flatMap((col) => col.productSlugs)
      .filter((s) => s !== p.slug);
    const related = [...new Set(siblings)].slice(0, 3).map((s) => productIds.get(s)).filter(Boolean);
    await ProductModel.updateOne({ slug: p.slug }, { $set: { relatedProducts: related } });
  }
  console.log("[seed] linked concerns/collections/related products");

  // --- Reviews + rating aggregates -------------------------------------------
  let reviewCount = 0;
  for (const p of products) {
    const productId = productIds.get(p.slug);
    if (!productId) continue;
    for (const r of p.reviews) {
      await upsert(
        ReviewModel,
        { product: productId, authorName: r.authorName },
        {
          rating: r.rating,
          title: r.title,
          body: r.body,
          verifiedPurchase: r.verifiedPurchase,
          status: r.status,
          ...(r.verifiedPurchase ? { user: customer._id } : {}),
        },
      );
      reviewCount += 1;
    }
    const visible = await ReviewModel.find({
      product: productId,
      status: { $in: ["approved", "featured"] },
    }).lean();
    const ratingCount = visible.length;
    const ratingAvg =
      ratingCount === 0
        ? 0
        : Math.round((visible.reduce((sum, r) => sum + r.rating, 0) / ratingCount) * 10) / 10;
    await ProductModel.updateOne({ slug: p.slug }, { $set: { ratingAvg, ratingCount } });
  }
  console.log(`[seed] reviews: ${reviewCount} (rating aggregates recomputed)`);

  // --- Journal ----------------------------------------------------------------
  for (const post of blogPosts) {
    await upsert(
      BlogPostModel,
      { slug: post.slug },
      {
        title: post.title,
        excerpt: post.excerpt,
        content: post.content,
        tags: post.tags,
        author: { user: owner._id, name: post.authorName, bio: post.authorBio },
        status: "published",
        publishedAt: post.publishedAt,
        seo: post.seo,
        deletedAt: null,
      },
    );
  }
  console.log(`[seed] blog posts: ${blogPosts.length}`);

  // --- FAQs, policies, homepage, announcements --------------------------------
  for (const f of faqs) {
    await upsert(FaqModel, { question: f.question }, { answer: f.answer, category: f.category, order: f.order, status: "published" });
  }
  for (const pol of policies) {
    await upsert(
      PolicyPageModel,
      { slug: pol.slug },
      {
        title: pol.title,
        content: pol.content,
        seo: {
          metaTitle: `${pol.title} | OJAS`,
          metaDescription: `${pol.title} of OJAS — Ayurvedic Atelier.`,
          schemaType: "WebPage",
          lastFactCheckedAt: new Date("2026-07-01T00:00:00.000Z"),
        },
      },
    );
  }
  for (const s of homepageSections) {
    await upsert(HomepageSectionModel, { type: s.type as HomepageSectionType }, {
      title: s.title,
      subtitle: s.subtitle,
      body: s.body,
      cta: s.cta,
      config: s.config,
      order: s.order,
      enabled: true,
    });
  }
  for (const a of announcements) {
    await upsert(AnnouncementModel, { message: a.message }, { href: a.href, order: a.order, active: true });
  }
  console.log(
    `[seed] faqs: ${faqs.length}, policies: ${policies.length}, homepage sections: ${homepageSections.length}, announcements: ${announcements.length}`,
  );

  // --- Commerce config ---------------------------------------------------------
  for (const m of shippingMethods) await upsert(ShippingMethodModel, { name: m.name }, m);
  for (const t of taxRules) await upsert(TaxRuleModel, { name: t.name }, t);
  for (const c of coupons) await upsert(CouponModel, { code: c.code }, { ...c, createdBy: owner._id });
  await upsert(SettingsModel, { key: "store" }, settingsSeed);
  for (const sp of systemPageSeo) {
    await upsert(SystemPageSeoModel, { pageKey: sp.pageKey }, {
      seo: {
        metaTitle: sp.metaTitle,
        metaDescription: sp.metaDescription,
        ...(sp.quickAnswer ? { quickAnswer: sp.quickAnswer } : {}),
        schemaType: sp.pageKey === "home" ? "Organization" : "WebPage",
        lastFactCheckedAt: new Date("2026-07-01T00:00:00.000Z"),
      },
    });
  }
  console.log(
    `[seed] shipping: ${shippingMethods.length}, tax rules: ${taxRules.length}, coupons: ${coupons.length}, settings singleton, system pages: ${systemPageSeo.length}`,
  );

  await mongoose.disconnect();
  console.log("[seed] done ✅");
  console.log("[seed] admin login:    admin@ojas.in / " + (process.env.SEED_ADMIN_PASSWORD ? "(SEED_ADMIN_PASSWORD)" : adminPassword));
  console.log("[seed] customer login: customer@ojas.in / " + (process.env.SEED_CUSTOMER_PASSWORD ? "(SEED_CUSTOMER_PASSWORD)" : customerPassword));
}

main().catch((err) => {
  console.error("[seed] failed:", err);
  process.exit(1);
});
