import { NextResponse } from "next/server";
import { z } from "zod";
import { Types } from "mongoose";
import { connectDb } from "@backend/lib/db";
import { jsonError, parseBody, withErrorHandling } from "@/lib/api";
import { requireAdminApi } from "@/lib/admin/apiGuard";
import { audit } from "@/lib/admin/audit";
import { applyTransition, canTransition, IllegalTransitionError } from "@/lib/orders/stateMachine";
import { releaseInventory, restockInventory } from "@/lib/checkout/inventory";
import { sendOrderLifecycleEmail } from "@/lib/emails/orderEmails";
import { OrderModel, PaymentModel } from "@backend/models";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ orderNumber: string }> };

export const GET = withErrorHandling("admin/orders/get", async (_request: Request, ctx: Ctx) => {
  const { user, response } = await requireAdminApi("admin");
  if (!user) return response;
  const { orderNumber } = await ctx.params;

  await connectDb();
  const order = await OrderModel.findOne({ orderNumber }).lean();
  if (!order) return jsonError(404, "not_found", "Order not found");
  const payment = await PaymentModel.findOne({ order: order._id }).lean();
  return NextResponse.json({ order, payment });
});

const actionSchema = z.object({
  action: z.enum(["mark_processing", "mark_shipped", "mark_delivered", "cancel", "refund"]),
  note: z.string().max(500).optional(),
  tracking: z
    .object({
      carrier: z.string().max(60).optional(),
      number: z.string().max(80).optional(),
      url: z.string().max(300).optional(),
    })
    .optional(),
});

const ACTION_TO_STATUS = {
  mark_processing: "processing",
  mark_shipped: "shipped",
  mark_delivered: "delivered",
  cancel: "cancelled",
  refund: "refunded",
} as const;

/**
 * Fulfilment actions (support+). Every change goes through the state machine;
 * shipped/delivered/refunded dispatch the branded lifecycle emails; cancel
 * and refund return stock (release for unsettled, restock for settled orders).
 */
export const POST = withErrorHandling("admin/orders/action", async (request: Request, ctx: Ctx) => {
  const { user, response } = await requireAdminApi("admin");
  if (!user) return response;
  const { orderNumber } = await ctx.params;

  const { data, response: bad } = await parseBody(request, actionSchema);
  if (bad) return bad;

  await connectDb();
  const order = await OrderModel.findOne({ orderNumber });
  if (!order) return jsonError(404, "not_found", "Order not found");

  const target = ACTION_TO_STATUS[data.action];
  if (!canTransition(order.status, target)) {
    return jsonError(
      409,
      "illegal_transition",
      `An order in "${order.status}" can't move to "${target}"`,
    );
  }
  const wasSettled = ["paid", "processing", "shipped", "delivered"].includes(order.status);
  const before = order.status;

  if (data.action === "mark_shipped" && data.tracking) {
    order.set({ tracking: data.tracking });
  }

  try {
    applyTransition(
      order,
      target,
      data.note ?? `Set by ${user.email ?? "admin"}`,
      new Types.ObjectId(user.id),
    );
  } catch (err) {
    if (err instanceof IllegalTransitionError) {
      return jsonError(409, "illegal_transition", err.message);
    }
    throw err;
  }

  if (data.action === "cancel") {
    if (wasSettled) await restockInventory(order.items);
    else await releaseInventory(order.items);
  }
  if (data.action === "refund") {
    order.payment.status = "refunded";
    await PaymentModel.updateOne({ order: order._id }, { $set: { status: "refunded" } });
    await restockInventory(order.items);
  }

  await order.save();

  if (data.action === "mark_shipped") await sendOrderLifecycleEmail(order, "shipped");
  if (data.action === "mark_delivered") await sendOrderLifecycleEmail(order, "delivered");
  if (data.action === "refund") await sendOrderLifecycleEmail(order, "refunded");

  await audit({
    actorId: user.id,
    actorEmail: user.email,
    action: `orders.${data.action}`,
    entityType: "Order",
    entityId: String(order._id),
    before: { status: before },
    after: { status: target, note: data.note },
  });

  return NextResponse.json({ order: order.toObject() });
});
