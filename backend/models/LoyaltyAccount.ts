import { Schema, type Types } from "mongoose";
import { intValidator } from "@backend/models/common";
import { getModel } from "@backend/models/registry";

/**
 * Loyalty/rewards account. Tier keys and thresholds are configured in
 * Settings.loyalty.tiers (admin-editable, seeded in Phase 1) — `tier` here is
 * a cached key recomputed from lifetimePoints whenever points change.
 */
export interface LoyaltyAccount {
  user: Types.ObjectId;
  pointsBalance: number;
  lifetimePoints: number;
  tier: string;
  /** Year the birthday perk was last granted, to prevent double-granting. */
  birthdayRewardYear: number | null;
  createdAt: Date;
  updatedAt: Date;
}

const LoyaltyAccountSchema = new Schema<LoyaltyAccount>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    pointsBalance: { type: Number, default: 0, validate: intValidator, min: 0 },
    lifetimePoints: { type: Number, default: 0, validate: intValidator, min: 0 },
    tier: { type: String, default: "base", trim: true, index: true },
    birthdayRewardYear: { type: Number, validate: intValidator, default: null },
  },
  { timestamps: true },
);

LoyaltyAccountSchema.index({ user: 1 }, { unique: true });

export const LoyaltyAccountModel = getModel<LoyaltyAccount>("LoyaltyAccount", LoyaltyAccountSchema);
