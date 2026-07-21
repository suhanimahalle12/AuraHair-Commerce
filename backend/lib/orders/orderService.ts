import { Types } from "mongoose";
import { connectDb } from "@backend/lib/db";
import { logger } from "@/lib/logger";
import { getCartView, type CartIdentity } from "@/lib/cartService";
import {
  buildQuote,
  orderAmounts,
  shippingRateFor,
  type Quote,
} from "@/lib/checkout/pricing";
import {
  commitInventory,
  releaseInventory,
  reserveInventory,
  sweepExpiredReservations,
} from "@/lib/checkout/inventory";
import { nextOrderNumber } from "@/lib/orders/orderNumber";
import { applyTransition } from "@/lib/orders/stateMachine";
import { sendOrderConfirmation } from "@/lib/emails/orderEmails";
import {
  CartModel,
  CouponModel,
  CouponRedemptionModel,
  LoyaltyAccountModel,
  LoyaltyTransactionModel,
  OrderModel,
  PaymentModel,
  SettingsModel,
  ShippingMethodModel,
  UserModel,
  type Address,
  type Order,
  type PaymentProviderName,
} from "@backend/models";

/** Order domain service — the ONLY module that creates orders or moves money-state. */

export class CheckoutError extends Error {
  constructor(
    public code:
      | "cart_empty"
      | "shipping_method_invalid"
      | "coupon_invalid"
      | "cod_disabled"
      | "gateway_unavailable"
      | "out_of_stock",
    message: string,
  ) {
    super(message);
  }
}

export interface CreateOrderInput {
  identity: CartIdentity;
  userId?: string;
  email: string;
  phone?: string;
  shippingAddress: Address;
  billingAddress?: Address;
  shippingMethodId: string;
  paymentMethod: PaymentProviderName;
  couponCode?: string;
}

export interface CreatedOrder {
  order: InstanceType<typeof OrderModel>;
  quote: Quote;
}

export async function createOrder(input: CreateOrderInput): Promise<CreatedOrder> {
  await connectDb();
  await sweepExpiredReservations();

  const cart = await getCartView(input.identity);
  if (cart.items.length === 0) {
    throw new CheckoutError("cart_empty", "Your cart is empty");
  }

  if (input.paymentMethod === "cod") {
    const settings = await SettingsModel.findOne({ key: "store" }).select("codEnabled").lean();
    if (!settings?.codEnabled) {
      throw new CheckoutError("cod_disabled", "Cash on delivery is currently unavailable");
    }
  }

  const quote = await buildQuote(cart, {
    couponCode: input.couponCode,
    userId: input.userId,
    email: input.email,
    state: input.shippingAddress.state,
  });
  if (input.couponCode && quote.coupon && !quote.coupon.valid) {
    throw new CheckoutError("coupon_invalid", quote.coupon.reason ?? "This code can't be applied");
  }

  const method = await ShippingMethodModel.findOne({
    _id: new Types.ObjectId(input.shippingMethodId),
    active: true,
  }).lean();
  if (!method) {
    throw new CheckoutError("shipping_method_invalid", "Please choose a shipping method");
  }
  const shippingPaise = shippingRateFor(method, quote.subtotalPaise, quote.coupon?.freeShipping ?? false);
  const amounts = orderAmounts(quote, shippingPaise);

  const items = cart.items.map((i) => ({
    product: new Types.ObjectId(i.productId),
    productName: i.name,
    variantSku: i.variantSku,
    variantLabel: i.variantLabel,
    image: i.image ?? undefined,
    quantity: i.quantity,
    unitPricePaise: i.unitPricePaise,
    lineTotalPaise: i.lineTotalPaise,
  }));

  // Reserve stock for the payment window (all-or-nothing).
  try {
    await reserveInventory(items);
  } catch {
    throw new CheckoutError(
      "out_of_stock",
      "Part of your cart just sold out. Please review it and try again.",
    );
  }

  let order: InstanceType<typeof OrderModel>;
  try {
    const orderNumber = await nextOrderNumber();
    order = await OrderModel.create({
      orderNumber,
      ...(input.userId ? { user: new Types.ObjectId(input.userId) } : {}),
      email: input.email.toLowerCase(),
      phone: input.phone,
      items,
      amounts,
      ...(quote.coupon?.valid ? { couponCode: quote.coupon.code } : {}),
      shippingAddress: input.shippingAddress,
      billingAddress: input.billingAddress ?? input.shippingAddress,
      shippingMethod: {
        name: method.name,
        ratePaise: shippingPaise,
        etaDaysMin: method.etaDaysMin,
        etaDaysMax: method.etaDaysMax,
      },
      status: "pending",
      statusHistory: [{ status: "pending", note: "Order created", at: new Date() }],
      payment: { provider: input.paymentMethod, status: "pending" },
    });

    await PaymentModel.create({
      order: order._id,
      provider: input.paymentMethod,
      amountPaise: amounts.totalPaise,
      currency: "INR",
      status: "created",
    });
  } catch (err) {
    await releaseInventory(items);
    throw err;
  }

  // The cart is consumed by the order.
  await CartModel.deleteOne(
    input.identity.userId
      ? { user: new Types.ObjectId(input.identity.userId) }
      : { sessionId: input.identity.sessionId },
  );

  logger.info(
    { orderNumber: order.orderNumber, totalPaise: amounts.totalPaise, method: input.paymentMethod },
    "order created",
  );
  return { order, quote };
}

/** Post-payment side effects: coupon redemption + loyalty earn. Idempotent by design. */
async function settleOrderPerks(order: Order & { _id: Types.ObjectId }): Promise<void> {
  if (order.couponCode) {
    const coupon = await CouponModel.findOne({ code: order.couponCode }).select("_id").lean();
    if (coupon) {
      try {
        await CouponRedemptionModel.create({
          coupon: coupon._id,
          ...(order.user ? { user: order.user } : {}),
          email: order.email,
          order: order._id,
          discountPaise: order.amounts.discountPaise,
        });
        await CouponModel.updateOne({ _id: coupon._id }, { $inc: { timesRedeemed: 1 } });
      } catch (err) {
        // Unique (coupon, order) index makes replays no-ops.
        if ((err as { code?: number }).code !== 11000) throw err;
      }
    }
  }

  if (order.user) {
    const settings = await SettingsModel.findOne({ key: "store" }).select("loyalty").lean();
    const per100 = settings?.loyalty.pointsPer100Rupees ?? 0;
    const points = Math.floor(order.amounts.totalPaise / 10_000) * per100;
    if (points > 0) {
      const account = await LoyaltyAccountModel.findOneAndUpdate(
        { user: order.user },
        { $setOnInsert: { user: order.user } },
        { new: true, upsert: true },
      );
      // Idempotency: one earn transaction per order.
      const already = await LoyaltyTransactionModel.findOne({
        account: account._id,
        order: order._id,
        type: "earn",
      }).lean();
      if (!already) {
        await LoyaltyTransactionModel.create({
          account: account._id,
          user: order.user,
          type: "earn",
          points,
          order: order._id,
          note: `Order ${order.orderNumber}`,
        });
        account.pointsBalance += points;
        account.lifetimePoints += points;
        const tiers = [...(settings?.loyalty.tiers ?? [])].sort(
          (a, b) => b.minLifetimePoints - a.minLifetimePoints,
        );
        const tier = tiers.find((t) => account.lifetimePoints >= t.minLifetimePoints);
        if (tier) account.tier = tier.key;
        await account.save();
      }
    }
  }
}

/**
 * Marks an order paid — callable from the client-confirm endpoint AND the
 * webhook, in any order, any number of times (idempotent).
 */
export async function markOrderPaid(params: {
  orderNumber: string;
  providerPaymentId?: string;
  providerOrderId?: string;
  webhookEventId?: string;
}): Promise<{ order: Order | null; alreadyProcessed: boolean }> {
  await connectDb();
  const order = await OrderModel.findOne({ orderNumber: params.orderNumber });
  if (!order) return { order: null, alreadyProcessed: false };

  const payment = await PaymentModel.findOne({ order: order._id });

  // Webhook replay guard: record the event id atomically; skip if seen.
  if (params.webhookEventId && payment) {
    const marked = await PaymentModel.updateOne(
      { _id: payment._id, processedWebhookEventIds: { $ne: params.webhookEventId } },
      { $push: { processedWebhookEventIds: params.webhookEventId } },
    );
    if (marked.modifiedCount === 0) {
      return { order: order.toObject(), alreadyProcessed: true };
    }
  }

  if (order.status !== "pending" && order.status !== "payment_failed") {
    // Client confirm raced the webhook (or vice versa) — already settled.
    return { order: order.toObject(), alreadyProcessed: true };
  }

  applyTransition(order, "paid", "Payment captured");
  order.payment.status = "captured";
  if (params.providerPaymentId) order.payment.providerPaymentId = params.providerPaymentId;
  if (params.providerOrderId) order.payment.providerOrderId = params.providerOrderId;
  await order.save();

  if (payment) {
    payment.status = "captured";
    if (params.providerPaymentId) payment.providerPaymentId = params.providerPaymentId;
    if (params.providerOrderId) payment.providerOrderId = params.providerOrderId;
    await payment.save();
  }

  await commitInventory(order.items);
  await settleOrderPerks(order);
  await sendOrderConfirmation(order);

  logger.info({ orderNumber: order.orderNumber }, "order marked paid");
  return { order: order.toObject(), alreadyProcessed: false };
}

/** COD: the order is confirmed immediately; payment settles on delivery. */
export async function confirmCodOrder(orderNumber: string): Promise<Order | null> {
  await connectDb();
  const order = await OrderModel.findOne({ orderNumber, "payment.provider": "cod" });
  if (!order || order.status !== "pending") return order?.toObject() ?? null;

  applyTransition(order, "processing", "Cash on delivery confirmed");
  await order.save();

  await commitInventory(order.items);
  await settleOrderPerks(order);
  await sendOrderConfirmation(order);

  logger.info({ orderNumber }, "COD order confirmed");
  return order.toObject();
}

export async function markOrderPaymentFailed(params: {
  orderNumber: string;
  reason?: string;
  webhookEventId?: string;
}): Promise<void> {
  await connectDb();
  const order = await OrderModel.findOne({ orderNumber: params.orderNumber });
  if (!order || order.status !== "pending") return;

  const payment = await PaymentModel.findOne({ order: order._id });
  if (params.webhookEventId && payment) {
    const marked = await PaymentModel.updateOne(
      { _id: payment._id, processedWebhookEventIds: { $ne: params.webhookEventId } },
      { $push: { processedWebhookEventIds: params.webhookEventId } },
    );
    if (marked.modifiedCount === 0) return;
  }

  applyTransition(order, "payment_failed", params.reason ?? "Payment failed");
  order.payment.status = "failed";
  await order.save();
  if (payment) {
    payment.status = "failed";
    await payment.save();
  }
  await releaseInventory(order.items);
  logger.info({ orderNumber: params.orderNumber }, "order payment failed; stock released");
}

/** Confirmation-page access: order number + matching email (or the owning user). */
export async function getOrderForConfirmation(
  orderNumber: string,
  accessor: { email?: string; userId?: string },
): Promise<Order | null> {
  await connectDb();
  const order = await OrderModel.findOne({ orderNumber }).lean();
  if (!order) return null;
  const emailOk = accessor.email && order.email === accessor.email.toLowerCase();
  const userOk = accessor.userId && order.user && String(order.user) === accessor.userId;
  return emailOk || userOk ? order : null;
}

/** Saves the checkout address onto a logged-in user's address book (best effort — never throws). */
export async function rememberAddress(userId: string, address: Address): Promise<void> {
  try {
    const user = await UserModel.findById(userId);
    if (!user) return;
    const exists = user.addresses.some(
      (a) => a.line1 === address.line1 && a.postalCode === address.postalCode,
    );
    if (!exists && user.addresses.length < 10) {
      // Pick fields explicitly — `address` may be a Mongoose subdocument,
      // whose spread yields internals rather than schema fields.
      user.addresses.push({
        fullName: address.fullName,
        phone: address.phone,
        line1: address.line1,
        line2: address.line2,
        city: address.city,
        state: address.state,
        postalCode: address.postalCode,
        country: address.country,
        isDefault: user.addresses.length === 0,
      });
      await user.save();
    }
  } catch (err) {
    logger.warn({ err, userId }, "could not save checkout address to address book");
  }
}
