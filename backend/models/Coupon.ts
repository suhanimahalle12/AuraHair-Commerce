import { Schema, type Types } from "mongoose";
import { intValidator } from "@backend/models/common";
import { getModel } from "@backend/models/registry";

export const COUPON_TYPES = ["percent", "flat", "free_shipping"] as const;
export type CouponType = (typeof COUPON_TYPES)[number];

/**
 * Discount codes — used surgically (loyalty perks, first order, birthday),
 * never as dominant visual language (CLAUDE.md §1).
 */
export interface Coupon {
  code: string;
  description?: string;
  type: CouponType;
  /** Percent discounts in basis points (10% = 1000). Set for type "percent". */
  percentBps?: number;
  /** Flat discount in paise. Set for type "flat". */
  amountPaise?: number;
  minSubtotalPaise: number;
  /** Cap for percent discounts; null = uncapped. */
  maxDiscountPaise: number | null;
  startsAt?: Date;
  endsAt?: Date;
  usageLimitTotal: number | null;
  usageLimitPerUser: number | null;
  /** Loyalty tier keys eligible to redeem; empty = everyone. */
  eligibleTiers: string[];
  active: boolean;
  /** Denormalized counter, incremented atomically on redemption. */
  timesRedeemed: number;
  createdBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const CouponSchema = new Schema<Coupon>(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true, index: true },
    description: { type: String, trim: true },
    type: { type: String, enum: COUPON_TYPES, required: true },
    percentBps: {
      type: Number,
      validate: intValidator,
      min: 1,
      max: 10_000,
      required: function (this: { type?: CouponType }) {
        return this.type === "percent";
      },
    },
    amountPaise: {
      type: Number,
      validate: intValidator,
      min: 1,
      required: function (this: { type?: CouponType }) {
        return this.type === "flat";
      },
    },
    minSubtotalPaise: { type: Number, default: 0, validate: intValidator, min: 0 },
    maxDiscountPaise: { type: Number, validate: intValidator, min: 0, default: null },
  },
  { timestamps: true },
);

CouponSchema.add({
  startsAt: { type: Date },
  endsAt: { type: Date },
  usageLimitTotal: { type: Number, validate: intValidator, min: 1, default: null },
  usageLimitPerUser: { type: Number, validate: intValidator, min: 1, default: null },
  eligibleTiers: { type: [String], default: [] },
  active: { type: Boolean, default: true, index: true },
  timesRedeemed: { type: Number, default: 0, validate: intValidator, min: 0 },
  createdBy: { type: Schema.Types.ObjectId, ref: "User" },
});

export const CouponModel = getModel<Coupon>("Coupon", CouponSchema);
