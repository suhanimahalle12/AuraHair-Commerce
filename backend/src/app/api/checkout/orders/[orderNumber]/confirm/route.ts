import { NextResponse } from "next/server";
import { jsonError, parseBody, withErrorHandling } from "@/lib/api";
import { markOrderPaid } from "@/lib/orders/orderService";
import { verifyRazorpayPaymentSignature } from "@/lib/payments/razorpay";
import { razorpayConfirmSchema } from "@/lib/validation/checkout";
import { connectDb } from "@backend/lib/db";
import { logger } from "@/lib/logger";
import { OrderModel } from "@backend/models";

export const dynamic = "force-dynamic";

/**
 * Razorpay client-side success callback. Signature-verified; the webhook is
 * the authoritative backstop and both paths are idempotent.
 */
export const POST = withErrorHandling(
  "checkout/confirm",
  async (request: Request, context: { params: Promise<{ orderNumber: string }> }) => {
    const { data, response } = await parseBody(request, razorpayConfirmSchema);
    if (response) return response;

    const { orderNumber } = await context.params;
    await connectDb();
    const order = await OrderModel.findOne({ orderNumber }).lean();
    if (!order) return jsonError(404, "order_not_found", "Order not found");

    if (order.payment.providerOrderId !== data.razorpay_order_id) {
      logger.warn({ orderNumber }, "razorpay confirm with mismatched provider order id");
      return jsonError(400, "verification_failed", "Payment verification failed");
    }

    const verified = await verifyRazorpayPaymentSignature({
      razorpayOrderId: data.razorpay_order_id,
      razorpayPaymentId: data.razorpay_payment_id,
      signature: data.razorpay_signature,
    });
    if (!verified) {
      logger.warn({ orderNumber }, "razorpay signature verification failed");
      return jsonError(400, "verification_failed", "Payment verification failed");
    }

    await markOrderPaid({
      orderNumber,
      providerPaymentId: data.razorpay_payment_id,
      providerOrderId: data.razorpay_order_id,
    });

    return NextResponse.json({
      ok: true,
      redirect: `/checkout/confirmation/${orderNumber}?e=${encodeURIComponent(order.email)}`,
    });
  },
);
