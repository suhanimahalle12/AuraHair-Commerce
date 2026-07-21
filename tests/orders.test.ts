import crypto from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

let mongod: MongoMemoryServer;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongod.getUri("ojas-orders-test");
  process.env.NEXTAUTH_SECRET = "test-secret-at-least-16-chars";
  const { connectDb } = await import("@backend/lib/db");
  await connectDb();
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

beforeEach(async () => {
  const models = await import("@backend/models");
  await Promise.all([
    models.ProductModel.deleteMany({}),
    models.CartModel.deleteMany({}),
    models.OrderModel.deleteMany({}),
    models.PaymentModel.deleteMany({}),
    models.SettingsModel.deleteMany({}),
    models.ShippingMethodModel.deleteMany({}),
    models.TaxRuleModel.deleteMany({}),
    models.CouponModel.deleteMany({}),
    models.CouponRedemptionModel.deleteMany({}),
    models.LoyaltyAccountModel.deleteMany({}),
    models.LoyaltyTransactionModel.deleteMany({}),
    models.CounterModel.deleteMany({}),
    models.UserModel.deleteMany({}),
  ]);
});

async function seedCheckoutWorld() {
  const models = await import("@backend/models");
  await models.SettingsModel.create({
    codEnabled: true,
    freeShippingThresholdPaise: 300_000,
    loyalty: {
      pointsPer100Rupees: 5,
      redeemPaisePerPoint: 100,
      tiers: [
        { key: "initiate", name: "Initiate", minLifetimePoints: 0, perks: [] },
        { key: "devotee", name: "Devotee", minLifetimePoints: 100, perks: [] },
      ],
    },
  });
  const method = await models.ShippingMethodModel.create({
    name: "Standard",
    ratePaise: 15_000,
    freeAbovePaise: 300_000,
    zone: { countries: ["IN"], states: [] },
    etaDaysMin: 2,
    etaDaysMax: 7,
    active: true,
    order: 1,
  });
  await models.TaxRuleModel.create({ name: "GST 18%", rateBps: 1_800, country: "IN", active: true });
  const product = await models.ProductModel.create({
    name: "Test Oil",
    slug: "test-oil",
    status: "active",
    format: "oil",
    variants: [{ sku: "OJ-X-100", label: "100 ml", pricePaise: 245_000, stockOnHand: 10, isDefault: true }],
  });
  return { method, product };
}

const ADDRESS = {
  fullName: "Asha Rao",
  phone: "9876543210",
  line1: "12 Lotus Lane",
  city: "Bengaluru",
  state: "Karnataka",
  postalCode: "560001",
  country: "IN",
  isDefault: false,
};

describe("order state machine", () => {
  it("allows only legal transitions", async () => {
    const { canTransition, applyTransition, IllegalTransitionError } = await import(
      "@/lib/orders/stateMachine"
    );
    expect(canTransition("pending", "paid")).toBe(true);
    expect(canTransition("pending", "processing")).toBe(true);
    expect(canTransition("paid", "shipped")).toBe(false); // must go through processing
    expect(canTransition("delivered", "pending")).toBe(false);
    expect(canTransition("cancelled", "paid")).toBe(false);

    const order = { status: "pending" as const, statusHistory: [] as never[] };
    expect(() => applyTransition(order, "delivered")).toThrow(IllegalTransitionError);
    applyTransition(order, "paid", "test");
    expect(order.status).toBe("paid");
    expect(order.statusHistory).toHaveLength(1);
  });
});

describe("payment signature verification", () => {
  it("verifies and rejects Razorpay payment signatures", async () => {
    const { verifyRazorpayPaymentSignature } = await import("@/lib/payments/razorpay");
    const secret = "rzp_test_secret";
    const signature = crypto.createHmac("sha256", secret).update("order_1|pay_1").digest("hex");

    expect(
      await verifyRazorpayPaymentSignature({
        razorpayOrderId: "order_1",
        razorpayPaymentId: "pay_1",
        signature,
        keySecret: secret,
      }),
    ).toBe(true);
    expect(
      await verifyRazorpayPaymentSignature({
        razorpayOrderId: "order_1",
        razorpayPaymentId: "pay_TAMPERED",
        signature,
        keySecret: secret,
      }),
    ).toBe(false);
  });

  it("verifies Stripe webhook signatures and rejects stale timestamps", async () => {
    const { verifyStripeWebhookSignature } = await import("@/lib/payments/stripe");
    const secret = "whsec_test";
    const body = '{"id":"evt_1"}';
    const t = Math.floor(Date.now() / 1000);
    const v1 = crypto.createHmac("sha256", secret).update(`${t}.${body}`).digest("hex");

    expect(
      await verifyStripeWebhookSignature({
        rawBody: body,
        signatureHeader: `t=${t},v1=${v1}`,
        webhookSecret: secret,
      }),
    ).toBe(true);

    const stale = t - 3600;
    const staleSig = crypto.createHmac("sha256", secret).update(`${stale}.${body}`).digest("hex");
    expect(
      await verifyStripeWebhookSignature({
        rawBody: body,
        signatureHeader: `t=${stale},v1=${staleSig}`,
        webhookSecret: secret,
      }),
    ).toBe(false);
  });
});

describe("inventory reservation", () => {
  it("reserves all-or-nothing and prevents overselling", async () => {
    const { product } = await seedCheckoutWorld();
    const { reserveInventory, InventoryError } = await import("@/lib/checkout/inventory");
    const { ProductModel } = await import("@backend/models");

    await reserveInventory([{ product: product._id, variantSku: "OJ-X-100", quantity: 8 }]);
    let fresh = await ProductModel.findById(product._id).lean();
    expect(fresh?.variants[0]?.stockReserved).toBe(8);

    // Only 2 sellable left — a 3-unit reservation must fail AND roll back.
    await expect(
      reserveInventory([{ product: product._id, variantSku: "OJ-X-100", quantity: 3 }]),
    ).rejects.toThrow(InventoryError);
    fresh = await ProductModel.findById(product._id).lean();
    expect(fresh?.variants[0]?.stockReserved).toBe(8);
  });

  it("commit decrements stock and bumps soldCount; release restores", async () => {
    const { product } = await seedCheckoutWorld();
    const { commitInventory, releaseInventory, reserveInventory } = await import(
      "@/lib/checkout/inventory"
    );
    const { ProductModel } = await import("@backend/models");
    const line = { product: product._id, variantSku: "OJ-X-100", quantity: 2 };

    await reserveInventory([line]);
    await commitInventory([line]);
    let fresh = await ProductModel.findById(product._id).lean();
    expect(fresh?.variants[0]?.stockOnHand).toBe(8);
    expect(fresh?.variants[0]?.stockReserved).toBe(0);
    expect(fresh?.soldCount).toBe(2);

    await reserveInventory([line]);
    await releaseInventory([line]);
    fresh = await ProductModel.findById(product._id).lean();
    expect(fresh?.variants[0]?.stockOnHand).toBe(8);
    expect(fresh?.variants[0]?.stockReserved).toBe(0);
  });
});

describe("order creation + COD flow (end to end)", () => {
  it("creates the order, clears the cart, confirms COD, commits stock, earns loyalty, redeems coupon", async () => {
    const { method, product } = await seedCheckoutWorld();
    const models = await import("@backend/models");
    await models.CouponModel.create({
      code: "FIRSTRITUAL",
      type: "percent",
      percentBps: 1_000,
      maxDiscountPaise: 100_000,
      minSubtotalPaise: 200_000,
      active: true,
    });
    const user = await models.UserModel.create({ name: "Asha", email: "asha@example.com" });

    const { addToCart } = await import("@/lib/cartService");
    const identity = { userId: user._id.toString() };
    await addToCart(identity, "test-oil", "OJ-X-100", 2); // ₹4,900

    const { createOrder, confirmCodOrder } = await import("@/lib/orders/orderService");
    const { order } = await createOrder({
      identity,
      userId: user._id.toString(),
      email: "asha@example.com",
      shippingAddress: ADDRESS,
      shippingMethodId: String(method._id),
      paymentMethod: "cod",
      couponCode: "FIRSTRITUAL",
    });

    // Amounts: subtotal 490000, discount 49000, shipping 0 (≥ freeAbove 300000), total 441000
    expect(order.orderNumber).toMatch(/^OJ-\d{4}-\d{6}$/);
    expect(order.amounts.subtotalPaise).toBe(490_000);
    expect(order.amounts.discountPaise).toBe(49_000);
    expect(order.amounts.shippingPaise).toBe(0);
    expect(order.amounts.totalPaise).toBe(441_000);
    expect(order.amounts.taxPaise).toBe(Math.round((441_000 * 1_800) / 11_800));

    // Cart consumed; stock reserved.
    expect(await models.CartModel.findOne({ user: user._id })).toBeNull();
    let fresh = await models.ProductModel.findById(product._id).lean();
    expect(fresh?.variants[0]?.stockReserved).toBe(2);

    const confirmed = await confirmCodOrder(order.orderNumber);
    expect(confirmed?.status).toBe("processing");

    // Stock committed.
    fresh = await models.ProductModel.findById(product._id).lean();
    expect(fresh?.variants[0]?.stockOnHand).toBe(8);
    expect(fresh?.variants[0]?.stockReserved).toBe(0);
    expect(fresh?.soldCount).toBe(2);

    // Coupon redeemed exactly once.
    expect(await models.CouponRedemptionModel.countDocuments({})).toBe(1);
    const coupon = await models.CouponModel.findOne({ code: "FIRSTRITUAL" }).lean();
    expect(coupon?.timesRedeemed).toBe(1);

    // Loyalty earned: ₹4,410 → 44 × 5 = 220 points → devotee tier (>100).
    const account = await models.LoyaltyAccountModel.findOne({ user: user._id }).lean();
    expect(account?.pointsBalance).toBe(220);
    expect(account?.tier).toBe("devotee");

    // Re-confirming is a no-op (idempotent).
    await confirmCodOrder(order.orderNumber);
    expect(await models.CouponRedemptionModel.countDocuments({})).toBe(1);
    fresh = await models.ProductModel.findById(product._id).lean();
    expect(fresh?.soldCount).toBe(2);
  });

  it("rememberAddress copies fields from a hydrated order subdocument (regression)", async () => {
    const { method } = await seedCheckoutWorld();
    const models = await import("@backend/models");
    const user = await models.UserModel.create({ name: "Asha", email: "asha2@example.com" });

    const { addToCart } = await import("@/lib/cartService");
    const identity = { userId: user._id.toString() };
    await addToCart(identity, "test-oil", "OJ-X-100", 1);

    const { createOrder, rememberAddress } = await import("@/lib/orders/orderService");
    const { order } = await createOrder({
      identity,
      userId: user._id.toString(),
      email: "asha2@example.com",
      shippingAddress: ADDRESS,
      shippingMethodId: String(method._id),
      paymentMethod: "cod",
    });

    // Pass the hydrated subdocument exactly as the route does.
    await rememberAddress(user._id.toString(), order.shippingAddress);
    const fresh = await models.UserModel.findById(user._id).lean();
    expect(fresh?.addresses).toHaveLength(1);
    expect(fresh?.addresses[0]?.line1).toBe("12 Lotus Lane");
    expect(fresh?.addresses[0]?.postalCode).toBe("560001");
    expect(fresh?.addresses[0]?.isDefault).toBe(true);
  });

  it("rejects checkout beyond available stock", async () => {
    const { method } = await seedCheckoutWorld();
    const models = await import("@backend/models");
    // Someone else holds 9 of 10 units.
    await models.ProductModel.updateOne(
      { slug: "test-oil" },
      { $set: { "variants.0.stockReserved": 9 } },
    );

    const { addToCart } = await import("@/lib/cartService");
    const identity = { sessionId: "guest-x" };
    await addToCart(identity, "test-oil", "OJ-X-100", 1);
    // Reservation raced up after the cart was built:
    await models.ProductModel.updateOne(
      { slug: "test-oil" },
      { $set: { "variants.0.stockReserved": 10 } },
    );

    const { createOrder, CheckoutError } = await import("@/lib/orders/orderService");
    await expect(
      createOrder({
        identity,
        email: "guest@example.com",
        shippingAddress: ADDRESS,
        shippingMethodId: String(method._id),
        paymentMethod: "cod",
      }),
    ).rejects.toThrow(CheckoutError);
  });
});

describe("online payment lifecycle", () => {
  async function makePendingOnlineOrder() {
    const { method } = await seedCheckoutWorld();
    const { addToCart } = await import("@/lib/cartService");
    const identity = { sessionId: "guest-pay" };
    await addToCart(identity, "test-oil", "OJ-X-100", 1);

    const { createOrder } = await import("@/lib/orders/orderService");
    const { order } = await createOrder({
      identity,
      email: "guest@example.com",
      shippingAddress: ADDRESS,
      shippingMethodId: String(method._id),
      paymentMethod: "razorpay",
    });
    return order;
  }

  it("markOrderPaid is idempotent across webhook replays and race with client confirm", async () => {
    const order = await makePendingOnlineOrder();
    const models = await import("@backend/models");
    const { markOrderPaid } = await import("@/lib/orders/orderService");

    const first = await markOrderPaid({
      orderNumber: order.orderNumber,
      providerPaymentId: "pay_1",
      webhookEventId: "evt_1",
    });
    expect(first.alreadyProcessed).toBe(false);

    const replay = await markOrderPaid({
      orderNumber: order.orderNumber,
      providerPaymentId: "pay_1",
      webhookEventId: "evt_1",
    });
    expect(replay.alreadyProcessed).toBe(true);

    const clientRace = await markOrderPaid({
      orderNumber: order.orderNumber,
      providerPaymentId: "pay_1",
    });
    expect(clientRace.alreadyProcessed).toBe(true);

    const fresh = await models.OrderModel.findOne({ orderNumber: order.orderNumber }).lean();
    expect(fresh?.status).toBe("paid");
    const product = await models.ProductModel.findOne({ slug: "test-oil" }).lean();
    expect(product?.soldCount).toBe(1); // committed exactly once
    expect(product?.variants[0]?.stockOnHand).toBe(9);
  });

  it("payment failure releases the reservation", async () => {
    const order = await makePendingOnlineOrder();
    const models = await import("@backend/models");
    const { markOrderPaymentFailed } = await import("@/lib/orders/orderService");

    await markOrderPaymentFailed({ orderNumber: order.orderNumber, reason: "card declined" });

    const fresh = await models.OrderModel.findOne({ orderNumber: order.orderNumber }).lean();
    expect(fresh?.status).toBe("payment_failed");
    const product = await models.ProductModel.findOne({ slug: "test-oil" }).lean();
    expect(product?.variants[0]?.stockReserved).toBe(0);
    expect(product?.variants[0]?.stockOnHand).toBe(10); // never decremented
  });

  it("sweeps expired pending orders and releases their stock", async () => {
    const order = await makePendingOnlineOrder();
    const models = await import("@backend/models");

    // Backdate past the payment window (native update bypasses immutable createdAt).
    await models.OrderModel.collection.updateOne(
      { orderNumber: order.orderNumber },
      { $set: { createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000) } },
    );

    const { sweepExpiredReservations } = await import("@/lib/checkout/inventory");
    const swept = await sweepExpiredReservations();
    expect(swept).toBe(1);

    const fresh = await models.OrderModel.findOne({ orderNumber: order.orderNumber }).lean();
    expect(fresh?.status).toBe("cancelled");
    const product = await models.ProductModel.findOne({ slug: "test-oil" }).lean();
    expect(product?.variants[0]?.stockReserved).toBe(0);
  });
});
