import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { jsonError, parseBody, withErrorHandling } from "@/lib/api";
import { clientIpFrom, rateLimit } from "@backend/lib/rateLimit";
import { resolveCartIdentity } from "@/lib/cartIdentity";
import {
  CheckoutError,
  confirmCodOrder,
  createOrder,
  markOrderPaymentFailed,
  rememberAddress,
} from "@/lib/orders/orderService";
import { createRazorpayOrder } from "@/lib/payments/razorpay";
import { createStripeCheckoutSession } from "@/lib/payments/stripe";
import { placeOrderSchema } from "@/lib/validation/checkout";
import { env } from "@/lib/env";
import { getRazorpayKeys, resolveActiveGateway } from "@/lib/payments/keys";
import { connectDb } from "@backend/lib/db";
import { logger } from "@/lib/logger";
import { GiftCardModel, OrderModel, PaymentModel } from "@backend/models";

export const dynamic = "force-dynamic";

function checkoutErrorResponse(err: unknown) {
  if (err instanceof CheckoutError) {
    const status = err.code === "out_of_stock" ? 409 : 400;
    return jsonError(status, err.code, err.message);
  }
  return null;
}

export const POST = withErrorHandling("checkout/orders", async (request: Request) => {
  const ip = clientIpFrom(new Headers(request.headers));
  const limited = rateLimit(`checkout:${ip}`, 10, 15 * 60 * 1000);
  if (!limited.ok) {
    return jsonError(429, "rate_limited", "Too many attempts. Please try again shortly.");
  }

  const { data, response } = await parseBody(request, placeOrderSchema);
  if (response) return response;

  // Guard: the chosen online gateway must actually be configured.
  if (data.paymentMethod !== "cod" && data.paymentMethod !== (await resolveActiveGateway())) {
    return jsonError(400, "gateway_unavailable", "That payment method isn't available right now.");
  }

  const session = await getServerSession(authOptions);
  const identity = await resolveCartIdentity({ createGuest: false });
  if (!identity.userId && !identity.sessionId) {
    return jsonError(400, "cart_empty", "Your cart is empty");
  }

  let created;
  try {
    created = await createOrder({
      identity,
      userId: session?.user?.id,
      email: data.email,
      phone: data.shippingAddress.phone,
      shippingAddress: {
        ...data.shippingAddress,
        country: "IN",
        line2: data.shippingAddress.line2 || undefined,
        isDefault: false,
      },
      billingAddress: data.billingSameAsShipping
        ? undefined
        : data.billingAddress
          ? {
              ...data.billingAddress,
              country: "IN",
              line2: data.billingAddress.line2 || undefined,
              isDefault: false,
            }
          : undefined,
      shippingMethodId: data.shippingMethodId,
      paymentMethod: data.paymentMethod,
      couponCode: data.couponCode || undefined,
    });
  } catch (err) {
    const handled = checkoutErrorResponse(err);
    if (handled) return handled;
    throw err;
  }

  const { order } = created;
  if (session?.user?.id) {
    await rememberAddress(session.user.id, order.shippingAddress);
  }

  if (data.giftCardCode) {
    await connectDb();
    const gc = await GiftCardModel.findOne({ code: data.giftCardCode.toUpperCase().trim() });
    if (gc && gc.status === "active" && gc.remainingBalancePaise > 0) {
      const amountToDeduct = Math.min(gc.remainingBalancePaise, order.amounts.totalPaise);
      gc.remainingBalancePaise -= amountToDeduct;
      if (gc.remainingBalancePaise <= 0) {
        gc.remainingBalancePaise = 0;
        gc.status = "redeemed";
      }
      gc.redemptions.push({
        orderNumber: order.orderNumber,
        amountPaise: amountToDeduct,
        redeemedAt: new Date(),
      });
      await gc.save();
    }
  }

  const site = env().NEXT_PUBLIC_SITE_URL;
  const confirmationPath = `/checkout/confirmation/${order.orderNumber}?e=${encodeURIComponent(order.email)}`;

  switch (data.paymentMethod) {
    case "cod": {
      await confirmCodOrder(order.orderNumber);
      return NextResponse.json(
        { method: "cod", orderNumber: order.orderNumber, redirect: confirmationPath },
        { status: 201 },
      );
    }

    case "razorpay": {
      try {
        const rzpOrder = await createRazorpayOrder({
          amountPaise: order.amounts.totalPaise,
          receipt: order.orderNumber,
        });
        await connectDb();
        await OrderModel.updateOne(
          { _id: order._id },
          { $set: { "payment.providerOrderId": rzpOrder.id } },
        );
        await PaymentModel.updateOne(
          { order: order._id },
          { $set: { providerOrderId: rzpOrder.id } },
        );
        return NextResponse.json(
          {
            method: "razorpay",
            orderNumber: order.orderNumber,
            redirect: confirmationPath,
            razorpay: {
              keyId: (await getRazorpayKeys()).keyId,
              orderId: rzpOrder.id,
              amountPaise: order.amounts.totalPaise,
              name: "OJAS — Ayurvedic Atelier",
              description: `Order ${order.orderNumber}`,
              prefillEmail: order.email,
              prefillContact: order.phone,
            },
          },
          { status: 201 },
        );
      } catch (err) {
        logger.error({ err, orderNumber: order.orderNumber }, "razorpay init failed");
        await markOrderPaymentFailed({ orderNumber: order.orderNumber, reason: "Gateway unavailable" });
        return jsonError(502, "gateway_error", "The payment gateway is unreachable. Please try again.");
      }
    }

    case "stripe": {
      try {
        const stripeSession = await createStripeCheckoutSession({
          amountPaise: order.amounts.totalPaise,
          orderNumber: order.orderNumber,
          customerEmail: order.email,
          successUrl: `${site}${confirmationPath}`,
          cancelUrl: `${site}/cart`,
        });
        await connectDb();
        await OrderModel.updateOne(
          { _id: order._id },
          { $set: { "payment.providerOrderId": stripeSession.id } },
        );
        await PaymentModel.updateOne(
          { order: order._id },
          { $set: { providerOrderId: stripeSession.id } },
        );
        return NextResponse.json(
          { method: "stripe", orderNumber: order.orderNumber, redirect: stripeSession.url },
          { status: 201 },
        );
      } catch (err) {
        logger.error({ err, orderNumber: order.orderNumber }, "stripe init failed");
        await markOrderPaymentFailed({ orderNumber: order.orderNumber, reason: "Gateway unavailable" });
        return jsonError(502, "gateway_error", "The payment gateway is unreachable. Please try again.");
      }
    }
  }
});
