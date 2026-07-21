import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import mongoose, { Types } from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

let mongod: MongoMemoryServer;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongod.getUri("ojas-pricing-test");
  process.env.NEXTAUTH_SECRET = "test-secret-at-least-16-chars";
  const { connectDb } = await import("@backend/lib/db");
  await connectDb();
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

beforeEach(async () => {
  const { CouponModel, CouponRedemptionModel, LoyaltyAccountModel } = await import("@backend/models");
  await Promise.all([
    CouponModel.deleteMany({}),
    CouponRedemptionModel.deleteMany({}),
    LoyaltyAccountModel.deleteMany({}),
  ]);
});

describe("GST-inclusive tax extraction", () => {
  it("extracts the included GST portion", async () => {
    const { extractInclusiveTax } = await import("@/lib/checkout/pricing");
    // ₹2,450 incl. 18% GST → GST = 245000 × 1800 / 11800 = 37,372.88… → 37,373
    expect(extractInclusiveTax(245_000, 1_800)).toBe(37_373);
    expect(extractInclusiveTax(0, 1_800)).toBe(0);
    expect(extractInclusiveTax(245_000, 0)).toBe(0);
    // Round-trip sanity: taxable + tax = total
    const tax = extractInclusiveTax(590_000, 1_800);
    expect(tax).toBe(90_000); // 590000 = 500000 × 1.18
  });
});

describe("shipping rates", () => {
  it("applies freeAbove thresholds and free-shipping coupons", async () => {
    const { shippingRateFor } = await import("@/lib/checkout/pricing");
    const standard = { ratePaise: 15_000, freeAbovePaise: 300_000 };
    expect(shippingRateFor(standard, 250_000, false)).toBe(15_000);
    expect(shippingRateFor(standard, 300_000, false)).toBe(0);
    expect(shippingRateFor(standard, 250_000, true)).toBe(0); // coupon wins
    const express = { ratePaise: 35_000, freeAbovePaise: null };
    expect(shippingRateFor(express, 900_000, false)).toBe(35_000);
  });
});

describe("coupon validation", () => {
  async function makeCoupon(overrides: Record<string, unknown> = {}) {
    const { CouponModel } = await import("@backend/models");
    return CouponModel.create({
      code: "TESTCODE",
      type: "percent",
      percentBps: 1_000,
      maxDiscountPaise: 100_000,
      minSubtotalPaise: 200_000,
      active: true,
      ...overrides,
    });
  }

  it("computes percent discounts with a cap", async () => {
    await makeCoupon();
    const { validateCoupon } = await import("@/lib/checkout/pricing");

    const small = await validateCoupon("testcode", { subtotalPaise: 400_000 });
    expect(small.valid).toBe(true);
    expect(small.discountPaise).toBe(40_000); // 10%

    const capped = await validateCoupon("TESTCODE", { subtotalPaise: 2_000_000 });
    expect(capped.discountPaise).toBe(100_000); // capped, not 200000
  });

  it("computes flat discounts clamped to subtotal", async () => {
    await makeCoupon({ code: "FLAT500", type: "flat", amountPaise: 50_000, percentBps: undefined });
    const { validateCoupon } = await import("@/lib/checkout/pricing");
    const check = await validateCoupon("FLAT500", { subtotalPaise: 240_000 });
    expect(check.valid).toBe(true);
    expect(check.discountPaise).toBe(50_000);
  });

  it("flags free-shipping coupons without a money discount", async () => {
    await makeCoupon({ code: "SHIPFREE", type: "free_shipping", percentBps: undefined });
    const { validateCoupon } = await import("@/lib/checkout/pricing");
    const check = await validateCoupon("SHIPFREE", { subtotalPaise: 240_000 });
    expect(check.valid).toBe(true);
    expect(check.freeShipping).toBe(true);
    expect(check.discountPaise).toBe(0);
  });

  it("rejects: inactive, expired, below minimum, exhausted", async () => {
    const { validateCoupon } = await import("@/lib/checkout/pricing");
    const ctx = { subtotalPaise: 400_000 };

    await makeCoupon({ active: false });
    expect((await validateCoupon("TESTCODE", ctx)).valid).toBe(false);

    const { CouponModel } = await import("@backend/models");
    await CouponModel.deleteMany({});
    await makeCoupon({ endsAt: new Date(Date.now() - 1000) });
    expect((await validateCoupon("TESTCODE", ctx)).valid).toBe(false);

    await CouponModel.deleteMany({});
    await makeCoupon();
    expect((await validateCoupon("TESTCODE", { subtotalPaise: 100_000 })).valid).toBe(false);

    await CouponModel.deleteMany({});
    await makeCoupon({ usageLimitTotal: 3, timesRedeemed: 3 });
    expect((await validateCoupon("TESTCODE", ctx)).valid).toBe(false);
  });

  it("enforces per-user usage limits across user id and email", async () => {
    const coupon = await makeCoupon({ usageLimitPerUser: 1 });
    const { CouponRedemptionModel } = await import("@backend/models");
    const { validateCoupon } = await import("@/lib/checkout/pricing");

    const userId = new Types.ObjectId();
    await CouponRedemptionModel.create({
      coupon: coupon._id,
      user: userId,
      email: "asha@example.com",
      order: new Types.ObjectId(),
      discountPaise: 10_000,
    });

    const byUser = await validateCoupon("TESTCODE", {
      subtotalPaise: 400_000,
      userId: userId.toString(),
    });
    expect(byUser.valid).toBe(false);

    const byEmail = await validateCoupon("TESTCODE", {
      subtotalPaise: 400_000,
      email: "ASHA@example.com",
    });
    expect(byEmail.valid).toBe(false);

    const stranger = await validateCoupon("TESTCODE", {
      subtotalPaise: 400_000,
      email: "other@example.com",
    });
    expect(stranger.valid).toBe(true);
  });

  it("restricts tier-perk coupons to the right loyalty tier", async () => {
    await makeCoupon({ eligibleTiers: ["luminary"] });
    const { LoyaltyAccountModel } = await import("@backend/models");
    const { validateCoupon } = await import("@/lib/checkout/pricing");
    const ctx = { subtotalPaise: 400_000 };

    expect((await validateCoupon("TESTCODE", ctx)).valid).toBe(false); // guest

    const member = new Types.ObjectId();
    await LoyaltyAccountModel.create({ user: member, tier: "initiate" });
    expect((await validateCoupon("TESTCODE", { ...ctx, userId: member.toString() })).valid).toBe(false);

    const luminary = new Types.ObjectId();
    await LoyaltyAccountModel.create({ user: luminary, tier: "luminary" });
    expect((await validateCoupon("TESTCODE", { ...ctx, userId: luminary.toString() })).valid).toBe(true);
  });
});

describe("order amounts", () => {
  it("totals = subtotal − discount + shipping (tax informational)", async () => {
    const { orderAmounts } = await import("@/lib/checkout/pricing");
    const amounts = orderAmounts(
      {
        subtotalPaise: 490_000,
        discountPaise: 49_000,
        coupon: null,
        shippingOptions: [],
        taxPaise: 67_271,
        taxRateBps: 1_800,
        taxName: "GST 18%",
      },
      15_000,
    );
    expect(amounts.totalPaise).toBe(456_000);
    expect(amounts.taxPaise).toBe(67_271);
  });
});
