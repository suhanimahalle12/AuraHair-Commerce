import { NextResponse } from "next/server";
import { connectDb } from "@backend/lib/db";
import { jsonError, parseBody, withErrorHandling } from "@/lib/api";
import { requireAdminApi } from "@/lib/admin/apiGuard";
import { GiftCardModel } from "@backend/models";
import { z } from "zod";

export const dynamic = "force-dynamic";

const updateSchema = z.object({
  recipientName: z.string().trim().min(1).optional(),
  recipientEmail: z.string().trim().email().optional(),
  senderName: z.string().optional(),
  message: z.string().optional(),
  expiryDate: z.string().optional(),
  status: z.enum(["active", "redeemed", "expired", "disabled"]).optional(),
  remainingBalancePaise: z.number().optional(),
});

export const PATCH = withErrorHandling("admin/marketing/gift-cards/update", async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
  const { response } = await requireAdminApi("admin");
  if (response) return response;

  const { id } = await params;
  const { data, response: bad } = await parseBody(request, updateSchema);
  if (bad) return bad;

  await connectDb();
  const card = await GiftCardModel.findById(id);
  if (!card) return jsonError(404, "not_found", "Gift card not found");

  if (data.recipientName !== undefined) card.recipientName = data.recipientName;
  if (data.recipientEmail !== undefined) card.recipientEmail = data.recipientEmail;
  if (data.senderName !== undefined) card.senderName = data.senderName;
  if (data.message !== undefined) card.message = data.message;
  if (data.expiryDate !== undefined) card.expiryDate = new Date(data.expiryDate);
  if (data.status !== undefined) card.status = data.status;
  if (data.remainingBalancePaise !== undefined) card.remainingBalancePaise = data.remainingBalancePaise;

  await card.save();
  return NextResponse.json({ item: card });
});

export const DELETE = withErrorHandling("admin/marketing/gift-cards/delete", async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
  const { response } = await requireAdminApi("admin");
  if (response) return response;

  const { id } = await params;
  await connectDb();
  await GiftCardModel.findByIdAndDelete(id);
  return NextResponse.json({ success: true });
});
