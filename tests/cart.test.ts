import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import mongoose, { Types } from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

let mongod: MongoMemoryServer;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongod.getUri("ojas-cart-test");
  process.env.NEXTAUTH_SECRET = "test-secret-at-least-16-chars";
  const { connectDb } = await import("@backend/lib/db");
  await connectDb();
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

async function seedProduct(overrides: Record<string, unknown> = {}) {
  const { ProductModel } = await import("@backend/models/Product");
  return ProductModel.create({
    name: "Test Ritual Oil",
    slug: "test-ritual-oil",
    status: "active",
    format: "oil",
    variants: [
      { sku: "OJ-T-100", label: "100 ml", pricePaise: 245_000, stockOnHand: 5, isDefault: true },
      { sku: "OJ-T-200", label: "200 ml", pricePaise: 420_000, stockOnHand: 0 },
    ],
    ...overrides,
  });
}

beforeEach(async () => {
  const { ProductModel } = await import("@backend/models/Product");
  const { CartModel } = await import("@backend/models/Cart");
  const { SettingsModel } = await import("@backend/models/Settings");
  await Promise.all([
    ProductModel.deleteMany({}),
    CartModel.deleteMany({}),
    SettingsModel.deleteMany({}),
  ]);
  await SettingsModel.create({ freeShippingThresholdPaise: 300_000 });
});

describe("product derived pricing", () => {
  it("computes minPricePaise from variants on save", async () => {
    const product = await seedProduct();
    expect(product.minPricePaise).toBe(245_000);
  });
});

describe("cart service", () => {
  const guest = { sessionId: "guest-abc" };

  it("adds items, computes totals and free-shipping progress", async () => {
    await seedProduct();
    const { addToCart } = await import("@/lib/cartService");

    const view = await addToCart(guest, "test-ritual-oil", "oj-t-100", 1);
    expect(view.itemCount).toBe(1);
    expect(view.subtotalPaise).toBe(245_000);
    expect(view.remainingForFreeShippingPaise).toBe(55_000);

    const second = await addToCart(guest, "test-ritual-oil", "OJ-T-100", 1);
    expect(second.itemCount).toBe(2);
    expect(second.subtotalPaise).toBe(490_000);
    expect(second.remainingForFreeShippingPaise).toBe(0);
  });

  it("clamps quantity to sellable stock and rejects sold-out variants", async () => {
    await seedProduct();
    const { addToCart, CartError } = await import("@/lib/cartService");

    const view = await addToCart(guest, "test-ritual-oil", "OJ-T-100", 9);
    expect(view.items[0]?.quantity).toBe(5); // stockOnHand 5

    await expect(addToCart(guest, "test-ritual-oil", "OJ-T-200", 1)).rejects.toThrow(CartError);
  });

  it("respects reservations when computing sellable stock", async () => {
    await seedProduct({
      slug: "reserved-oil",
      variants: [
        { sku: "OJ-R-100", label: "100 ml", pricePaise: 245_000, stockOnHand: 5, stockReserved: 4 },
      ],
    });
    const { addToCart } = await import("@/lib/cartService");
    const view = await addToCart(guest, "reserved-oil", "OJ-R-100", 3);
    expect(view.items[0]?.quantity).toBe(1);
  });

  it("updates and removes lines", async () => {
    await seedProduct();
    const { addToCart, removeCartItem, updateCartItem } = await import("@/lib/cartService");

    await addToCart(guest, "test-ritual-oil", "OJ-T-100", 2);
    const updated = await updateCartItem(guest, "OJ-T-100", 4);
    expect(updated.items[0]?.quantity).toBe(4);

    const removed = await removeCartItem(guest, "OJ-T-100");
    expect(removed.items).toHaveLength(0);
    expect(removed.subtotalPaise).toBe(0);
  });

  it("merges a guest cart into the user cart on login", async () => {
    await seedProduct();
    const { addToCart, getCartView, mergeGuestCartIntoUser } = await import("@/lib/cartService");
    const { CartModel } = await import("@backend/models/Cart");

    const userId = new Types.ObjectId().toString();
    await addToCart({ userId }, "test-ritual-oil", "OJ-T-100", 1);
    await addToCart(guest, "test-ritual-oil", "OJ-T-100", 2);

    await mergeGuestCartIntoUser(userId, guest.sessionId);

    const view = await getCartView({ userId });
    expect(view.items[0]?.quantity).toBe(3);
    expect(await CartModel.findOne({ sessionId: guest.sessionId })).toBeNull();
  });

  it("drops archived products from the view and persists the cleanup", async () => {
    const product = await seedProduct();
    const { addToCart, getCartView } = await import("@/lib/cartService");
    const { ProductModel } = await import("@backend/models/Product");
    const { CartModel } = await import("@backend/models/Cart");

    await addToCart(guest, "test-ritual-oil", "OJ-T-100", 1);
    await ProductModel.updateOne({ _id: product._id }, { $set: { status: "archived" } });

    const view = await getCartView(guest);
    expect(view.items).toHaveLength(0);

    const stored = await CartModel.findOne({ sessionId: guest.sessionId });
    expect(stored?.items).toHaveLength(0);
  });

  it("refreshes stale prices from the live product", async () => {
    const product = await seedProduct();
    const { addToCart, getCartView } = await import("@/lib/cartService");
    const { ProductModel } = await import("@backend/models/Product");

    await addToCart(guest, "test-ritual-oil", "OJ-T-100", 1);
    await ProductModel.updateOne(
      { _id: product._id },
      { $set: { "variants.0.pricePaise": 260_000 } },
    );

    const view = await getCartView(guest);
    expect(view.items[0]?.unitPricePaise).toBe(260_000);
    expect(view.subtotalPaise).toBe(260_000);
  });
});

describe("shop query building (pure)", () => {
  it("parses tolerant filters from URL params", async () => {
    const { parseShopFilters } = await import("@/lib/catalog");
    const filters = parseShopFilters({
      format: "oil",
      hairType: "nonsense",
      minPrice: "2000",
      maxPrice: "-5",
      sort: "price-asc",
      page: "3",
    });
    expect(filters.format).toBe("oil");
    expect(filters.hairType).toBeUndefined();
    expect(filters.minPriceRupees).toBe(2000);
    expect(filters.maxPriceRupees).toBeUndefined();
    expect(filters.sort).toBe("price-asc");
    expect(filters.page).toBe(3);
  });

  it("builds the Mongo query with paise conversion and resolved refs", async () => {
    const { buildShopQuery, parseShopFilters } = await import("@/lib/catalog");
    const concernId = new Types.ObjectId();
    const query = buildShopQuery(
      parseShopFilters({ format: "serum", minPrice: "2000", maxPrice: "5000", concern: "hair-fall" }),
      { concernId },
    );
    expect(query).toMatchObject({
      status: "active",
      deletedAt: null,
      format: "serum",
      concerns: concernId,
      minPricePaise: { $gte: 200_000, $lte: 500_000 },
    });
  });

  it("maps sorts to index-backed specs", async () => {
    const { shopSortSpec } = await import("@/lib/catalog");
    expect(shopSortSpec("featured")).toEqual({ soldCount: -1 });
    expect(shopSortSpec("price-asc")).toEqual({ minPricePaise: 1 });
    expect(shopSortSpec("rating")).toEqual({ ratingAvg: -1, ratingCount: -1 });
  });
});
