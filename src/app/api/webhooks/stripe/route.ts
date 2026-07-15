import { NextResponse } from "next/server";
import { jsonError, withErrorHandling } from "@/lib/api";
import { markOrderPaid } from "@/lib/orders/orderService";
import { verifyStripeWebhookSignature } from "@/lib/payments/stripe";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

interface StripeWebhookEvent {
  id: string;
  type: string;
  data?: {
    object?: {
      id?: string;
      payment_intent?: string;
      metadata?: { orderNumber?: string };
    };
  };
}

/** Stripe webhook (secondary gateway). Same idempotency guarantees as Razorpay. */
export const POST = withErrorHandling("webhooks/stripe", async (request: Request) => {
  const rawBody = await request.text();
  const signatureHeader = request.headers.get("stripe-signature") ?? "";

  if (!(await verifyStripeWebhookSignature({ rawBody, signatureHeader }))) {
    logger.warn("stripe webhook signature rejected");
    return jsonError(400, "invalid_signature", "Signature verification failed");
  }

  let event: StripeWebhookEvent;
  try {
    event = JSON.parse(rawBody) as StripeWebhookEvent;
  } catch {
    return jsonError(400, "invalid_json", "Body must be JSON");
  }

  if (event.type === "checkout.session.completed") {
    const orderNumber = event.data?.object?.metadata?.orderNumber;
    if (orderNumber) {
      await markOrderPaid({
        orderNumber,
        providerPaymentId: event.data?.object?.payment_intent,
        providerOrderId: event.data?.object?.id,
        webhookEventId: event.id,
      });
    }
  }

  return NextResponse.json({ received: true });
});
