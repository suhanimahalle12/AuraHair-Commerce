import { NextResponse } from "next/server";
import { connectDb } from "@backend/lib/db";
import { jsonError, parseBody, withErrorHandling } from "@/lib/api";
import { GiftCardModel } from "@backend/models";
import { z } from "zod";

export const dynamic = "force-dynamic";

const validateSchema = z.object({
  code: z.string().trim().optional(),
});

export const POST = withErrorHandling("checkout/gift-card/validate", async (request: Request) => {
  const { data, response: bad } = await parseBody(request, validateSchema);
  if (bad) return bad;

  const rawCode = data.code?.trim();
  if (!rawCode) {
    return jsonError(400, "invalid_gift_card", "Please enter a gift card code.");
  }

  await connectDb();
  const code = rawCode.toUpperCase();
  const giftCard = await GiftCardModel.findOne({ code }).lean();

  if (!giftCard) {
    return jsonError(400, "invalid_gift_card", "Invalid Gift Card.");
  }

  if (giftCard.status === "disabled") {
    return jsonError(400, "inactive_gift_card", "This Gift Card is inactive.");
  }

  if (giftCard.status === "expired" || (giftCard.expiryDate && new Date(giftCard.expiryDate) < new Date())) {
    return jsonError(400, "expired_gift_card", "This Gift Card has expired.");
  }

  if (giftCard.status === "redeemed" || giftCard.remainingBalancePaise <= 0) {
    return jsonError(400, "used_gift_card", "This Gift Card has already been used.");
  }

  return NextResponse.json({
    valid: true,
    code: giftCard.code,
    remainingBalancePaise: giftCard.remainingBalancePaise,
    initialValuePaise: giftCard.initialValuePaise,
    message: "Gift card code validated successfully.",
  });
});
