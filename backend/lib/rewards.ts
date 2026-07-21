import crypto from "node:crypto";
import { Types } from "mongoose";
import { connectDb } from "@backend/lib/db";
import { logger } from "@/lib/logger";
import {
  CouponModel,
  LoyaltyAccountModel,
  LoyaltyTransactionModel,
  SettingsModel,
} from "@backend/models";

/**
 * Rewards redemption (CLAUDE.md §3.15): points convert into a single-use
 * personal flat coupon (₹ value = points × redeemPaisePerPoint), spent
 * through the normal checkout coupon machinery.
 */

export const REDEEM_PRESETS = [100, 250, 500] as const;

export class RedeemError extends Error {
  constructor(
    public code: "invalid_amount" | "insufficient_points" | "not_configured",
    message: string,
  ) {
    super(message);
  }
}

export async function redeemPoints(
  userId: string,
  points: number,
): Promise<{ code: string; amountPaise: number; remainingPoints: number }> {
  if (!Number.isInteger(points) || points < 100) {
    throw new RedeemError("invalid_amount", "Redeem at least 100 points");
  }

  await connectDb();
  const settings = await SettingsModel.findOne({ key: "store" }).select("loyalty").lean();
  const paisePerPoint = settings?.loyalty.redeemPaisePerPoint ?? 0;
  if (paisePerPoint <= 0) {
    throw new RedeemError("not_configured", "Redemption isn't enabled yet");
  }

  const userObjectId = new Types.ObjectId(userId);

  // Atomic deduction — the guard condition prevents overdraw under races.
  const account = await LoyaltyAccountModel.findOneAndUpdate(
    { user: userObjectId, pointsBalance: { $gte: points } },
    { $inc: { pointsBalance: -points } },
    { new: true },
  );
  if (!account) {
    throw new RedeemError("insufficient_points", "You don't have that many points yet");
  }

  const amountPaise = points * paisePerPoint;
  const code = `RWD-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

  try {
    await CouponModel.create({
      code,
      description: `Rewards redemption — ${points} points`,
      type: "flat",
      amountPaise,
      minSubtotalPaise: 0,
      usageLimitTotal: 1,
      usageLimitPerUser: 1,
      active: true,
      createdBy: userObjectId,
    });
    await LoyaltyTransactionModel.create({
      account: account._id,
      user: userObjectId,
      type: "redeem",
      points: -points,
      note: `Redeemed for code ${code}`,
    });
  } catch (err) {
    // Refund the deduction if coupon/ledger creation failed.
    await LoyaltyAccountModel.updateOne({ _id: account._id }, { $inc: { pointsBalance: points } });
    throw err;
  }

  logger.info({ userId, points, code }, "loyalty points redeemed");
  return { code, amountPaise, remainingPoints: account.pointsBalance };
}
