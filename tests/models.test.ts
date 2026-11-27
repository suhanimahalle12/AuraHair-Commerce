import { afterAll, beforeAll, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import {
  KNOWN_AI_CRAWLERS,
  OrderModel,
  ProductModel,
  SettingsModel,
  SystemPageSeoModel,
  UserModel,
} from "@backend/models";

let mongod: MongoMemoryServer;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri("ojas-test"));
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

describe("slug generation (regression: admin creates omit slugs)", () => {
  it("auto-generates a slug from the name when absent", async () => {
    const { ProductModel } = await import("@backend/models/Product");
    const product = await ProductModel.create({
      name: "E2E Test Elixir & Co.",
      status: "active",
      format: "oil",
      variants: [{ sku: "OJ-SLUG-1", label: "100 ml", pricePaise: 200_000, stockOnHand: 1 }],
    });
    expect(product.slug).toBe("e2e-test-elixir-co");
    expect(product.seo.slug).toBe("e2e-test-elixir-co");
    await product.deleteOne();
  });
});

describe("Mongoose schemas (Phase 0 smoke, real in-memory MongoDB)", () => {
  it("registers every model from the barrel", () => {
    const registered = mongoose.modelNames().sort();
    expect(registered).toEqual(
      [
        "AdminSession",
        "Announcement",
        "AuditLog",
        "BlogPost",
        "Cart",
        "Category",
        "Collection",
        "Concern",
        "ContactSubmission",
        "Counter",
        "Coupon",
        "CouponRedemption",
        "EmailCampaign",
        "Faq",
        "GiftCard",
        "HomepageSection",
        "Ingredient",
        "LoginHistory",
        "LoyaltyAccount",
        "LoyaltyTransaction",
        "NewsletterSubscriber",
        "Order",
        "Payment",
        "PolicyPage",
        "Product",
        "PushNotification",
        "PushSubscription",
        "QAThread",

        "Redirect",
        "ReturnRequest",
        "Review",
        "Segment",
        "Settings",
        "ShippingMethod",
        "SupportTicket",
        "SystemPageSeo",
        "TaxRule",
        "User",
        "Wishlist",
      ].sort(),

    );
  });

  it("creates a product with variants, images and a populated SeoAeoGeo block", async () => {
    const product = await ProductModel.create({
      name: "Brahmi Bhringraj Ritual Oil",
      slug: "brahmi-bhringraj-ritual-oil",
      status: "active",
      format: "oil",
      shortDescription: "A slow-crafted scalp and strand oil.",
      variants: [
        { sku: "OJ-OIL-100", label: "100 ml", pricePaise: 245_000, stockOnHand: 40 },
        { sku: "OJ-OIL-200", label: "200 ml", pricePaise: 420_000, stockOnHand: 25 },
      ],
      images: [{ url: "/img/oil.jpg", alt: "Ritual oil bottle", order: 0 }],
      seo: {
        metaTitle: "Brahmi Bhringraj Ritual Oil | OJAS",
        quickAnswer: "A cold-pressed Ayurvedic hair oil with brahmi and bhringraj.",
        keyFacts: [{ label: "Format", value: "Oil" }],
        faqEntries: [{ question: "Is it vegan?", answer: "Yes." }],
      },
    });

    expect(product.seo?.slug).toBe("brahmi-bhringraj-ritual-oil"); // slug sync mirrors parent → seo
    expect(product.seo?.keyFacts).toHaveLength(1);
    expect(product.deletedAt).toBeNull();
  });

  it("enforces the ₹2,000 price floor on variants", async () => {
    await expect(
      ProductModel.create({
        name: "Too Cheap",
        slug: "too-cheap",
        format: "serum",
        variants: [{ sku: "OJ-BAD-1", label: "30 ml", pricePaise: 150_000 }],
      }),
    ).rejects.toThrow(/₹2,000/);
  });

  it("rejects non-integer money values", async () => {
    await expect(
      ProductModel.create({
        name: "Float Price",
        slug: "float-price",
        format: "serum",
        variants: [{ sku: "OJ-BAD-2", label: "30 ml", pricePaise: 200_000.5 }],
      }),
    ).rejects.toThrow(/integer/);
  });

  it("enforces unique user emails", async () => {
    await UserModel.init(); // wait for unique indexes to build before asserting on them
    await UserModel.create({ name: "Asha", email: "asha@example.com" });
    await expect(UserModel.create({ name: "Asha 2", email: "asha@example.com" })).rejects.toThrow(
      /duplicate key/i,
    );
  });

  it("requires at least one item and integer amounts on orders", async () => {
    const base = {
      orderNumber: "OJ-2026-000001",
      email: "asha@example.com",
      shippingAddress: {
        fullName: "Asha Rao",
        phone: "9999999999",
        line1: "12 Lotus Lane",
        city: "Bengaluru",
        state: "Karnataka",
        postalCode: "560001",
      },
      amounts: { subtotalPaise: 245_000, totalPaise: 289_100 },
      payment: { provider: "razorpay" as const },
    };
    await expect(OrderModel.create({ ...base, items: [] })).rejects.toThrow(/at least one item/);

    const order = await OrderModel.create({
      ...base,
      items: [
        {
          product: new mongoose.Types.ObjectId(),
          productName: "Brahmi Bhringraj Ritual Oil",
          variantSku: "OJ-OIL-100",
          variantLabel: "100 ml",
          quantity: 1,
          unitPricePaise: 245_000,
          lineTotalPaise: 245_000,
        },
      ],
    });
    expect(order.status).toBe("pending");
  });

  it("defaults the Settings singleton with all known AI crawlers allowed", async () => {
    const settings = await SettingsModel.create({});
    expect(settings.key).toBe("store");
    expect(settings.currency).toBe("INR");
    expect(settings.aiCrawlerPolicy.map((p) => p.bot).sort()).toEqual(
      [...KNOWN_AI_CRAWLERS].sort(),
    );
    expect(settings.aiCrawlerPolicy.every((p) => p.allow)).toBe(true);
  });

  it("keeps SystemPageSeo singletons unique per page key", async () => {
    await SystemPageSeoModel.init(); // wait for unique indexes to build before asserting on them
    await SystemPageSeoModel.create({ pageKey: "home", seo: { metaTitle: "OJAS" } });
    await expect(SystemPageSeoModel.create({ pageKey: "home" })).rejects.toThrow(/duplicate key/i);
  });
});
