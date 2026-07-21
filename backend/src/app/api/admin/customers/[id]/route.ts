import { NextResponse } from "next/server";
import { z } from "zod";
import { Types } from "mongoose";
import { connectDb } from "@backend/lib/db";
import { jsonError, parseBody, withErrorHandling } from "@/lib/api";
import { requireAdminApi } from "@/lib/admin/apiGuard";
import { audit } from "@/lib/admin/audit";
import { LoyaltyAccountModel, OrderModel, UserModel } from "@backend/models";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export const GET = withErrorHandling("admin/customers/get", async (_request: Request, ctx: Ctx) => {
  const { user, response } = await requireAdminApi("admin");
  if (!user) return response;
  const { id } = await ctx.params;
  if (!Types.ObjectId.isValid(id)) return jsonError(404, "not_found", "Not found");

  await connectDb();
  const customer = await UserModel.findById(id)
    .select("name email phone role createdAt segments marketingOptIn addresses")
    .lean();
  if (!customer || customer.role !== "client") return jsonError(404, "not_found", "Not found");

  const [orders, loyalty] = await Promise.all([
    OrderModel.find({ user: customer._id })
      .sort({ createdAt: -1 })
      .select("orderNumber status amounts.totalPaise payment.provider createdAt")
      .lean(),
    LoyaltyAccountModel.findOne({ user: customer._id }).lean(),
  ]);

  return NextResponse.json({ customer, orders, loyalty });
});

const updateSchema = z.object({
  segments: z.array(z.string().trim().min(1).max(40)).max(20),
});

/** Segment tags (CLAUDE.md §4 Customers) — manager+. */
export const PATCH = withErrorHandling("admin/customers/update", async (request: Request, ctx: Ctx) => {
  const { user, response } = await requireAdminApi("admin");
  if (!user) return response;
  const { id } = await ctx.params;
  if (!Types.ObjectId.isValid(id)) return jsonError(404, "not_found", "Not found");

  const { data, response: bad } = await parseBody(request, updateSchema);
  if (bad) return bad;

  await connectDb();
  const customer = await UserModel.findById(id);
  if (!customer || customer.role !== "client") return jsonError(404, "not_found", "Not found");
  const before = [...customer.segments];
  customer.set({ segments: [...new Set(data.segments.map((s) => s.toLowerCase()))] });
  await customer.save();

  await audit({
    actorId: user.id,
    actorEmail: user.email,
    action: "customers.segments",
    entityType: "User",
    entityId: id,
    before: { segments: before },
    after: { segments: customer.segments },
  });
  return NextResponse.json({ customer: customer.toObject() });
});
