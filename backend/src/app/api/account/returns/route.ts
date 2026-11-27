import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { connectDb } from "@backend/lib/db";
import { jsonError, parseBody, withErrorHandling } from "@/lib/api";
import { OrderModel, ReturnRequestModel } from "@backend/models";
import { Types } from "mongoose";
import { z } from "zod";

export const dynamic = "force-dynamic";

const returnItemSchema = z.object({
  name: z.string().min(1),
  sku: z.string().min(1),
  qty: z.number().min(1),
  pricePaise: z.number(),
  image: z.string().optional().default(""),
});

const createReturnSchema = z.object({
  orderNumber: z.string().trim().min(1),
  reason: z.string().trim().min(1, "Please select a return reason"),
  customerNotes: z.string().optional().default(""),
  items: z.array(returnItemSchema).min(1, "Please select at least one product to return"),
  uploadedImages: z.array(z.string()).optional().default([]),
});

export const GET = withErrorHandling("account/returns/list", async () => {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return jsonError(401, "unauthorized", "Please sign in to view return requests.");
  }

  await connectDb();
  const items = await ReturnRequestModel.find({
    userId: new Types.ObjectId(session.user.id),
  })
    .sort({ createdAt: -1 })
    .lean();

  return NextResponse.json({ items });
});

export const POST = withErrorHandling("account/returns/create", async (request: Request) => {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return jsonError(401, "unauthorized", "Please sign in to submit a return request.");
  }

  const { data, response: bad } = await parseBody(request, createReturnSchema);
  if (bad) return bad;

  await connectDb();
  const order = await OrderModel.findOne({
    orderNumber: data.orderNumber,
    user: new Types.ObjectId(session.user.id),
  });

  if (!order) {
    return jsonError(404, "order_not_found", "Order not found in your account.");
  }

  if (order.status !== "delivered") {
    return jsonError(400, "not_eligible", "Only delivered orders are eligible for return.");
  }

  // Calculate refund amount based on returned items
  const refundAmountPaise = data.items.reduce((acc, item) => acc + item.pricePaise * item.qty, 0);
  const rmaId = `RMA-2026-${Math.floor(1000 + Math.random() * 9000)}`;

  const created = await ReturnRequestModel.create({
    rmaId,
    orderNumber: order.orderNumber,
    userId: new Types.ObjectId(session.user.id),
    customerName: order.shippingAddress.fullName || session.user.name || "Customer",
    customerEmail: order.email || session.user.email || "",
    customerPhone: order.shippingAddress.phone || "",
    items: data.items,
    reason: data.reason,
    customerNotes: data.customerNotes,
    uploadedImages: data.uploadedImages,
    status: "pending",
    assignedStaff: "Support Team",
    refundAmountPaise,
    timeline: [
      {
        title: "Return Requested by Customer",
        date: new Date().toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" }),
        note: `Reason: ${data.reason}`,
      },
    ],
  });

  return NextResponse.json({ item: created }, { status: 201 });
});
