import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import mongoose, { Types } from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

let mongod: MongoMemoryServer;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongod.getUri("ojas-storefront-test");
  process.env.NEXTAUTH_SECRET = "test-secret-at-least-16-chars";
  const { connectDb } = await import("@backend/lib/db");
  await connectDb();
  // Text indexes must exist before $text queries in a fresh in-memory DB.
  const models = await import("@backend/models");
  await Promise.all([
    models.ProductModel.init(),
    models.BlogPostModel.init(),
    models.FaqModel.init(),
  ]);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

beforeEach(async () => {
  const models = await import("@backend/models");
  await Promise.all([
    models.ProductModel.deleteMany({}),
    models.ConcernModel.deleteMany({}),
    models.BlogPostModel.deleteMany({}),
    models.FaqModel.deleteMany({}),
    models.IngredientModel.deleteMany({}),
    models.SettingsModel.deleteMany({}),
    models.CouponModel.deleteMany({}),
    models.LoyaltyAccountModel.deleteMany({}),
    models.LoyaltyTransactionModel.deleteMany({}),
  ]);
});

function productDoc(overrides: Record<string, unknown>) {
  return {
    status: "active",
    variants: [
      {
        sku: `SKU-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
        label: "100 ml",
        pricePaise: 245_000,
        stockOnHand: 10,
        stockReserved: 0,
        isDefault: true,
      },
    ],
    hairTypes: ["all"],
    images: [],
    shortDescription: "",
    ratingAvg: 0,
    ratingCount: 0,
    minPricePaise: 245_000,
    ...overrides,
  };
}

describe("search", () => {
  it("finds products, posts and faqs by text; ingredients by prefix", async () => {
    const models = await import("@backend/models");
    await models.ProductModel.create(
      productDoc({ name: "Brahmi & Bhringraj Ritual Oil", slug: "p1", format: "oil", shortDescription: "For hair fall" }),
    );
    await models.ProductModel.create(
      productDoc({ name: "Hibiscus Silk Serum", slug: "p2", format: "serum", shortDescription: "Silicone-free slip" }),
    );
    await models.BlogPostModel.create({
      title: "The Case for Slow Oil",
      slug: "slow-oil",
      excerpt: "Why we infuse for 21 days",
      author: { name: "Meera" },
      status: "published",
      publishedAt: new Date(),
    });
    await models.FaqModel.create({
      question: "Do you ship internationally?",
      answer: "Not yet — India only.",
      category: "Shipping",
    });
    await models.IngredientModel.create({ name: "Bhringraj", slug: "bhringraj", status: "published" });

    const { searchStore } = await import("@/lib/search");

    const oil = await searchStore("bhringraj oil");
    expect(oil.products.map((p) => p.slug)).toContain("p1");
    expect(oil.ingredients.map((i) => i.slug)).toContain("bhringraj");

    const post = await searchStore("slow oil");
    expect(post.posts.map((p) => p.slug)).toContain("slow-oil");

    const faq = await searchStore("internationally");
    expect(faq.faqs[0]?.question).toMatch(/internationally/);

    const nothing = await searchStore("x");
    expect(nothing.total).toBe(0); // sub-2-char queries short-circuit
  });
});

describe("ritual regimen assembly", () => {
  it("assembles roles in order, respects hair type, adapts to flaky scalps", async () => {
    const { assembleRegimen } = await import("@/lib/ritual");
    const candidates = [
      productDoc({ name: "Oil", slug: "oil", format: "oil" }),
      productDoc({ name: "Treatment", slug: "treatment", format: "scalp-treatment" }),
      productDoc({ name: "Cleanser", slug: "cleanser", format: "shampoo" }),
      productDoc({ name: "Mask", slug: "mask", format: "hair-mask", hairTypes: ["curly", "coily"] }),
      productDoc({ name: "Serum", slug: "serum", format: "serum" }),
    ] as never[];

    const balanced = (await import("@/lib/ritual")).assembleRegimen(candidates, {
      concernSlug: "hair-fall",
      hairType: "curly",
      scalpState: "balanced",
    });
    expect(balanced.map((s) => s.role)).toEqual(["Treat", "Cleanse", "Repair", "Finish"]);
    expect(balanced[0]?.product.slug).toBe("oil"); // balanced scalp → oil first

    const flaky = assembleRegimen(candidates, {
      concernSlug: "hair-fall",
      hairType: "curly",
      scalpState: "flaky",
    });
    expect(flaky[0]?.product.slug).toBe("treatment"); // flaky → purification first

    // Straight hair can't use the curly-only mask → Repair role drops out.
    const straight = assembleRegimen(candidates, {
      concernSlug: "hair-fall",
      hairType: "straight",
      scalpState: "balanced",
    });
    expect(straight.map((s) => s.role)).toEqual(["Treat", "Cleanse", "Finish"]);

    // No product is recommended twice.
    const slugs = balanced.map((s) => s.product.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });
});

describe("rewards redemption", () => {
  it("converts points into a single-use flat coupon and debits the balance atomically", async () => {
    const models = await import("@backend/models");
    await models.SettingsModel.create({
      loyalty: { pointsPer100Rupees: 5, redeemPaisePerPoint: 100, tiers: [] },
    });
    const userId = new Types.ObjectId();
    await models.LoyaltyAccountModel.create({ user: userId, pointsBalance: 300, lifetimePoints: 300 });

    const { redeemPoints, RedeemError } = await import("@/lib/rewards");
    const result = await redeemPoints(userId.toString(), 250);
    expect(result.amountPaise).toBe(25_000);
    expect(result.remainingPoints).toBe(50);
    expect(result.code).toMatch(/^RWD-[0-9A-F]{8}$/);

    const coupon = await models.CouponModel.findOne({ code: result.code }).lean();
    expect(coupon?.type).toBe("flat");
    expect(coupon?.amountPaise).toBe(25_000);
    expect(coupon?.usageLimitTotal).toBe(1);

    // The freshly minted code validates through the normal checkout machinery.
    const { validateCoupon } = await import("@/lib/checkout/pricing");
    const check = await validateCoupon(result.code, { subtotalPaise: 240_000 });
    expect(check.valid).toBe(true);
    expect(check.discountPaise).toBe(25_000);

    // Overdraw is rejected.
    await expect(redeemPoints(userId.toString(), 250)).rejects.toThrow(RedeemError);
    const account = await models.LoyaltyAccountModel.findOne({ user: userId }).lean();
    expect(account?.pointsBalance).toBe(50);
    // Ledger has exactly one redeem entry.
    expect(await models.LoyaltyTransactionModel.countDocuments({ type: "redeem" })).toBe(1);
  });
});
