import { Schema, type Types } from "mongoose";
import { intValidator } from "@backend/models/common";
import { getModel } from "@backend/models/registry";

export const LOYALTY_TRANSACTION_TYPES = ["earn", "redeem", "adjust", "expire"] as const;
export type LoyaltyTransactionType = (typeof LOYALTY_TRANSACTION_TYPES)[number];

/** Append-only points ledger — pointsBalance is always the sum of these rows. */
export interface LoyaltyTransaction {
  account: Types.ObjectId;
  user?: Types.ObjectId;
  type: LoyaltyTransactionType;
  /** Signed: positive for earn/adjust-up, negative for redeem/expire/adjust-down. */
  points: number;
  order?: Types.ObjectId;
  note?: string;
  by?: Types.ObjectId; // admin actor for manual adjustments
  createdAt: Date;
}

const LoyaltyTransactionSchema = new Schema<LoyaltyTransaction>(
  {
    account: { type: Schema.Types.ObjectId, ref: "LoyaltyAccount", required: true, index: true },
    user: { type: Schema.Types.ObjectId, ref: "User", index: true },
    type: { type: String, enum: LOYALTY_TRANSACTION_TYPES, required: true },
    points: { type: Number, required: true, validate: intValidator },
    order: { type: Schema.Types.ObjectId, ref: "Order" },
    note: { type: String, trim: true },
    by: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

LoyaltyTransactionSchema.index({ account: 1, createdAt: -1 });

export const LoyaltyTransactionModel = getModel<LoyaltyTransaction>(
  "LoyaltyTransaction",
  LoyaltyTransactionSchema,
);
