import { NextResponse } from "next/server";
import { jsonError, withErrorHandling } from "@/lib/api";
import { markOrderPaid, markOrderPaymentFailed } from "@/lib/orders/orderService";
import { verifyRazorpayWebhookSignature } from "@/lib/payments/razorpay";
import { connectDb } from "@backend/lib/db";
import { logger } from "@/lib/logger";
import { OrderModel } from "@backend/models";

export const dynamic = "force-dynamic";

interface RazorpayWebhookEvent {
  event: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
        error_description?: string;
      };
    };
  };
}

/**
 * Razorpay webhook — the authoritative payment signal. Idempotent: the event
 * id is recorded on the Payment before processing, so redelivered events are
 * no-ops (CLAUDE.md §8).
 */
export const POST = withErrorHandling("webhooks/razorpay", async (request: Request) => {
  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature") ?? "";

  if (!(await verifyRazorpayWebhookSignature({ rawBody, signature }))) {
    logger.warn("razorpay webhook signature rejected");
    return jsonError(400, "invalid_signature", "Signature verification failed");
  }

  let event: RazorpayWebhookEvent;
  try {
    event = JSON.parse(rawBody) as RazorpayWebhookEvent;
  } catch {
    return jsonError(400, "invalid_json", "Body must be JSON");
  }

  const eventId = request.headers.get("x-razorpay-event-id") ?? undefined;
  const payment = event.payload?.payment?.entity;
  if (!payment?.order_id) return NextResponse.json({ received: true });

  await connectDb();
  const order = await OrderModel.findOne({ "payment.providerOrderId": payment.order_id })
    .select("orderNumber")
    .lean();
  if (!order) {
    logger.warn({ providerOrderId: payment.order_id }, "webhook for unknown order");
    return NextResponse.json({ received: true });
  }

  switch (event.event) {
    case "payment.captured":
      await markOrderPaid({
        orderNumber: order.orderNumber,
        providerPaymentId: payment.id,
        providerOrderId: payment.order_id,
        webhookEventId: eventId,
      });
      break;
    case "payment.failed":
      await markOrderPaymentFailed({
        orderNumber: order.orderNumber,
        reason: payment.error_description ?? "Payment failed",
        webhookEventId: eventId,
      });
      break;
    default:
      logger.debug({ event: event.event }, "razorpay webhook event ignored");
  }

  return NextResponse.json({ received: true });
});
