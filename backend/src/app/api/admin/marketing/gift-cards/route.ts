import { NextResponse } from "next/server";
import { connectDb } from "@backend/lib/db";
import { parseBody, withErrorHandling } from "@/lib/api";
import { requireAdminApi } from "@/lib/admin/apiGuard";
import { GiftCardModel } from "@backend/models";
import { z } from "zod";

export const dynamic = "force-dynamic";

const giftCardSchema = z.object({
  code: z.string().optional(),
  initialValuePaise: z.number().min(100),
  recipientName: z.string().trim().min(1),
  recipientEmail: z.string().trim().email(),
  senderName: z.string().optional().default("OJAS Atelier"),
  message: z.string().optional().default(""),
  expiryDate: z.string(),
  status: z.enum(["active", "redeemed", "expired", "disabled"]).optional().default("active"),
});

function generateGiftCardCode(): string {
  const rand = Math.floor(1000 + Math.random() * 9000);
  const rand2 = Math.floor(1000 + Math.random() * 9000);
  return `OJAS-GC-${rand}-${rand2}`;
}

export const GET = withErrorHandling("admin/marketing/gift-cards/list", async () => {
  const { response } = await requireAdminApi("admin");
  if (response) return response;

  await connectDb();
  const items = await GiftCardModel.find().sort({ createdAt: -1 }).lean();
  return NextResponse.json({ items });
});

export const POST = withErrorHandling("admin/marketing/gift-cards/create", async (request: Request) => {
  const { response } = await requireAdminApi("admin");
  if (response) return response;

  const { data, response: bad } = await parseBody(request, giftCardSchema);
  if (bad) return bad;

  await connectDb();
  const code = data.code?.trim().toUpperCase() || generateGiftCardCode();

  const created = await GiftCardModel.create({
    code,
    initialValuePaise: data.initialValuePaise,
    remainingBalancePaise: data.initialValuePaise,
    recipientName: data.recipientName,
    recipientEmail: data.recipientEmail,
    senderName: data.senderName,
    message: data.message,
    expiryDate: new Date(data.expiryDate),
    status: data.status,
    redemptions: [],
  });

  return NextResponse.json({ item: created }, { status: 201 });
});
