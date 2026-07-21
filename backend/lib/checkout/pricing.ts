import { Types } from "mongoose";
import { connectDb } from "@backend/lib/db";
import { addPaise, applyBps } from "@/lib/money";
import {
  CouponModel,
  CouponRedemptionModel,
  LoyaltyAccountModel,
  ShippingMethodModel,
  TaxRuleModel,
  type Coupon,
} from "@backend/models";
import type { CartView } from "@/lib/cartService";

/**
 * Checkout pricing engine — all integer paise, all server-side.
 *
 * Tax model (DECISIONS.md): catalog prices are GST-INCLUSIVE, the Indian D2C
 * norm. `taxPaise` is the GST portion extracted from the post-discount
 * merchandise value: amount × rate / (10000 + rateBps). It is informational
 * on receipts and does not add to the total.
 */

export interface CouponCheck {
  valid: boolean;
  code: string;
  reason?: string;
  discountPaise: number;
  freeShipping: boolean;
}

export interface ShippingOption {
  id: string;
  name: string;
  description: string;
  ratePaise: number;
  etaDaysMin: number | null;
  etaDaysMax: number | null;
}

export interface Quote {
  subtotalPaise: number;
  discountPaise: number;
  coupon: CouponCheck | null;
  shippingOptions: ShippingOption[];
  /** GST portion included in (subtotal − discount); informational. */
  taxPaise: number;
  taxRateBps: number;
  taxName: string | null;
}

export const NO_DISCOUNT: CouponCheck = {
  valid: false,
  code: "",
  discountPaise: 0,
  freeShipping: false,
};

/** GST included in a tax-inclusive amount at rateBps. */
export function extractInclusiveTax(amountPaise: number, rateBps: number): number {
  if (rateBps <= 0 || amountPaise <= 0) return 0;
  return Math.round((amountPaise * rateBps) / (10_000 + rateBps));
}

function couponDiscount(coupon: Coupon, subtotalPaise: number): { discountPaise: number; freeShipping: boolean } {
  switch (coupon.type) {
    case "percent": {
      let discount = applyBps(subtotalPaise, coupon.percentBps ?? 0);
      if (coupon.maxDiscountPaise !== null && coupon.maxDiscountPaise !== undefined) {
        discount = Math.min(discount, coupon.maxDiscountPaise);
      }
      return { discountPaise: Math.min(discount, subtotalPaise), freeShipping: false };
    }
    case "flat":
      return { discountPaise: Math.min(coupon.amountPaise ?? 0, subtotalPaise), freeShipping: false };
    case "free_shipping":
      return { discountPaise: 0, freeShipping: true };
  }
}

export async function validateCoupon(
  code: string,
  context: { subtotalPaise: number; userId?: string; email?: string },
): Promise<CouponCheck> {
  await connectDb();
  const normalized = code.trim().toUpperCase();
  const fail = (reason: string): CouponCheck => ({ ...NO_DISCOUNT, code: normalized, reason });

  const coupon = await CouponModel.findOne({ code: normalized }).lean();
  if (!coupon || !coupon.active) return fail("This code isn't active.");

  const now = new Date();
  if (coupon.startsAt && coupon.startsAt > now) return fail("This code isn't active yet.");
  if (coupon.endsAt && coupon.endsAt < now) return fail("This code has expired.");

  if (context.subtotalPaise < coupon.minSubtotalPaise) {
    return fail("Your cart doesn't meet this code's minimum yet.");
  }

  if (coupon.usageLimitTotal !== null && coupon.timesRedeemed >= coupon.usageLimitTotal) {
    return fail("This code has been fully redeemed.");
  }

  if (coupon.usageLimitPerUser !== null && (context.userId || context.email)) {
    const identityClauses = [
      ...(context.userId ? [{ user: new Types.ObjectId(context.userId) }] : []),
      ...(context.email ? [{ email: context.email.toLowerCase() }] : []),
    ];
    const used = await CouponRedemptionModel.countDocuments({
      coupon: coupon._id,
      $or: identityClauses,
    });
    if (used >= coupon.usageLimitPerUser) return fail("You've already used this code.");
  }

  if (coupon.eligibleTiers.length > 0) {
    if (!context.userId) return fail("This code is a member perk — sign in to use it.");
    const account = await LoyaltyAccountModel.findOne({
      user: new Types.ObjectId(context.userId),
    }).lean();
    if (!account || !coupon.eligibleTiers.includes(account.tier)) {
      return fail("This code belongs to a different rewards tier.");
    }
  }

  const { discountPaise, freeShipping } = couponDiscount(coupon, context.subtotalPaise);
  return { valid: true, code: normalized, discountPaise, freeShipping };
}

export function shippingRateFor(
  method: { ratePaise: number; freeAbovePaise: number | null },
  merchandisePaise: number,
  freeShippingCoupon: boolean,
): number {
  if (freeShippingCoupon) return 0;
  if (method.freeAbovePaise !== null && merchandisePaise >= method.freeAbovePaise) return 0;
  return method.ratePaise;
}

export async function buildQuote(
  cart: CartView,
  options: { couponCode?: string; userId?: string; email?: string; state?: string },
): Promise<Quote> {
  await connectDb();
  const subtotalPaise = cart.subtotalPaise;

  const coupon = options.couponCode
    ? await validateCoupon(options.couponCode, {
        subtotalPaise,
        userId: options.userId,
        email: options.email,
      })
    : null;
  const discountPaise = coupon?.valid ? coupon.discountPaise : 0;
  const merchandisePaise = subtotalPaise - discountPaise;

  const methods = await ShippingMethodModel.find({ active: true }).sort({ order: 1 }).lean();
  const applicable = methods.filter((m) => {
    const stateOk = m.zone.states.length === 0 || !options.state || m.zone.states.includes(options.state);
    return m.zone.countries.includes("IN") && stateOk;
  });

  const shippingOptions: ShippingOption[] = applicable.map((m) => ({
    id: String(m._id),
    name: m.name,
    description: m.description ?? "",
    ratePaise: shippingRateFor(m, subtotalPaise, coupon?.freeShipping ?? false),
    etaDaysMin: m.etaDaysMin ?? null,
    etaDaysMax: m.etaDaysMax ?? null,
  }));

  const taxRule = await TaxRuleModel.findOne({ active: true, country: "IN" })
    .sort({ priority: -1 })
    .lean();
  const taxRateBps = taxRule?.rateBps ?? 0;

  return {
    subtotalPaise,
    discountPaise,
    coupon,
    shippingOptions,
    taxPaise: extractInclusiveTax(merchandisePaise, taxRateBps),
    taxRateBps,
    taxName: taxRule?.name ?? null,
  };
}

/** Final order amounts for a chosen shipping option. */
export function orderAmounts(quote: Quote, shippingPaise: number) {
  const merchandise = quote.subtotalPaise - quote.discountPaise;
  return {
    subtotalPaise: quote.subtotalPaise,
    discountPaise: quote.discountPaise,
    shippingPaise,
    taxPaise: quote.taxPaise,
    totalPaise: addPaise(merchandise, shippingPaise),
  };
}
