import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDb } from "@backend/lib/db";
import { jsonError, parseBody, withErrorHandling } from "@/lib/api";
import { clientIpFrom, rateLimit } from "@backend/lib/rateLimit";
import { emailSchema } from "@/lib/validation/auth";
import { OrderModel } from "@backend/models";

export const dynamic = "force-dynamic";

const trackSchema = z.object({
  orderNumber: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^OJ-\d{4}-\d{6}$/, "Order numbers look like OJ-2026-000123"),
  email: emailSchema,
});

/** Track Order lookup (CLAUDE.md §3.16): order number + email, live status. */
export const POST = withErrorHandling("orders/track", async (request: Request) => {
  const ip = clientIpFrom(new Headers(request.headers));
  const limited = rateLimit(`track:${ip}`, 15, 15 * 60 * 1000);
  if (!limited.ok) {
    return jsonError(429, "rate_limited", "Too many lookups. Please try again shortly.");
  }

  const { data, response } = await parseBody(request, trackSchema);
  if (response) return response;

  await connectDb();
  const order = await OrderModel.findOne({
    orderNumber: data.orderNumber,
    email: data.email,
  }).lean();
  if (!order) {
    return jsonError(
      404,
      "order_not_found",
      "We couldn't find that order number with that email. Both must match the confirmation email.",
    );
  }

  return NextResponse.json({
    orderNumber: order.orderNumber,
    status: order.status,
    placedAt: order.createdAt,
    shippingMethod: order.shippingMethod?.name ?? null,
    etaDaysMin: order.shippingMethod?.etaDaysMin ?? null,
    etaDaysMax: order.shippingMethod?.etaDaysMax ?? null,
    trackingNumber: order.tracking?.number ?? null,
    trackingUrl: order.tracking?.url ?? null,
    items: order.items.map((i) => ({
      name: i.productName,
      variantLabel: i.variantLabel,
      quantity: i.quantity,
    })),
    history: order.statusHistory.map((h) => ({ status: h.status, note: h.note ?? null, at: h.at })),
  });
});
