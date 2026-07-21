import { Schema, type Types } from "mongoose";
import { intValidator } from "@backend/models/common";
import { getModel } from "@backend/models/registry";

/** One row per successful coupon use — powers usage limits and coupon-ROI reports. */
export interface CouponRedemption {
  coupon: Types.ObjectId;
  user?: Types.ObjectId; // absent for guests
  email?: string; // guest usage limiting
  order: Types.ObjectId;
  discountPaise: number;
  redeemedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const CouponRedemptionSchema = new Schema<CouponRedemption>(
  {
    coupon: { type: Schema.Types.ObjectId, ref: "Coupon", required: true, index: true },
    user: { type: Schema.Types.ObjectId, ref: "User", index: true },
    email: { type: String, lowercase: true, trim: true, index: true },
    order: { type: Schema.Types.ObjectId, ref: "Order", required: true },
    discountPaise: { type: Number, required: true, validate: intValidator, min: 0 },
    redeemedAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

// A coupon can be applied to a given order exactly once.
CouponRedemptionSchema.index({ coupon: 1, order: 1 }, { unique: true });

export const CouponRedemptionModel = getModel<CouponRedemption>(
  "CouponRedemption",
  CouponRedemptionSchema,
);
