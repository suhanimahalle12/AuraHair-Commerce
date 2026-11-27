import { NextResponse } from "next/server";
import { z } from "zod";
import { Types } from "mongoose";
import { connectDb } from "@backend/lib/db";
import { jsonError, parseBody, withErrorHandling } from "@/lib/api";
import { requireAdminApi } from "@/lib/admin/apiGuard";
import { audit } from "@/lib/admin/audit";
import { OrderModel, SegmentModel, UserModel } from "@backend/models";
import { syncAllCustomerSegments } from "@backend/lib/segments/segmentEngine";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export const GET = withErrorHandling("admin/segments/get", async (request: Request, ctx: Ctx) => {
  const { user, response } = await requireAdminApi("admin");
  if (!user) return response;

  const { id } = await ctx.params;
  await connectDb();

  let segment;
  if (Types.ObjectId.isValid(id)) {
    segment = await SegmentModel.findById(id).lean();
  } else {
    segment = await SegmentModel.findOne({ slug: id.toLowerCase() }).lean();
  }

  if (!segment) return jsonError(404, "not_found", "Segment not found");

  const url = new URL(request.url);
  const q = url.searchParams.get("q")?.trim();

  const userFilter: Record<string, unknown> = {
    role: "client",
    segments: { $in: [segment.slug, segment.name, segment.slug.toLowerCase(), segment.name.toLowerCase()] },
  };

  if (q) {
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    userFilter.$or = [{ name: rx }, { email: rx }];
  }

  const matchingUsers = await UserModel.find(userFilter)
    .sort({ createdAt: -1 })
    .limit(200)
    .select("name email createdAt segments phone marketingOptIn")
    .lean();

  const userIds = matchingUsers.map((u) => u._id);
  const SETTLED = ["paid", "processing", "shipped", "delivered"];

  const stats = await OrderModel.aggregate<{ _id: unknown; count: number; total: number }>([
    { $match: { user: { $in: userIds }, status: { $in: SETTLED } } },
    { $group: { _id: "$user", count: { $sum: 1 }, total: { $sum: "$amounts.totalPaise" } } },
  ]);

  const byUser = new Map(stats.map((s) => [String(s._id), s]));

  const customers = matchingUsers.map((u) => ({
    id: String(u._id),
    name: u.name,
    email: u.email,
    phone: u.phone ?? "",
    createdAt: u.createdAt,
    segments: u.segments ?? [],
    orderCount: byUser.get(String(u._id))?.count ?? 0,
    ltvPaise: byUser.get(String(u._id))?.total ?? 0,
  }));

  return NextResponse.json({
    segment: { ...segment, customerCount: customers.length },
    customers,
  });
});

const updateSegmentSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  description: z.string().trim().max(500).optional(),
  type: z.enum(["automated", "manual"]).optional(),
  status: z.enum(["active", "inactive"]).optional(),
  color: z.string().trim().optional(),
  rules: z
    .object({
      minOrders: z.number().min(0).optional(),
      maxOrders: z.number().min(0).optional(),
      minSpendRupees: z.number().min(0).optional(),
      maxSpendRupees: z.number().min(0).optional(),
      hairConcerns: z.array(z.string()).optional(),
      hasNewsletter: z.boolean().optional(),
      hasGiftCard: z.boolean().optional(),
      hasAbandonedCart: z.boolean().optional(),
      purchasedProductIds: z.array(z.string()).optional(),
    })
    .optional(),
});

export const PATCH = withErrorHandling("admin/segments/update", async (request: Request, ctx: Ctx) => {
  const { user, response } = await requireAdminApi("admin");
  if (!user) return response;

  const { id } = await ctx.params;
  if (!Types.ObjectId.isValid(id)) return jsonError(404, "invalid_id", "Invalid Segment ID");

  const { data, response: bad } = await parseBody(request, updateSegmentSchema);
  if (bad) return bad;

  await connectDb();
  const segment = await SegmentModel.findById(id);
  if (!segment) return jsonError(404, "not_found", "Segment not found");

  const before = segment.toObject();
  segment.set(data);
  await segment.save();

  await audit({
    actorId: user.id,
    actorEmail: user.email,
    action: "segments.update",
    entityType: "Segment",
    entityId: id,
    before,
    after: segment.toObject(),
  });

  await syncAllCustomerSegments();

  return NextResponse.json({ segment });
});

export const DELETE = withErrorHandling("admin/segments/delete", async (_request: Request, ctx: Ctx) => {
  const { user, response } = await requireAdminApi("admin");
  if (!user) return response;

  const { id } = await ctx.params;
  if (!Types.ObjectId.isValid(id)) return jsonError(404, "invalid_id", "Invalid Segment ID");

  await connectDb();
  const segment = await SegmentModel.findById(id);
  if (!segment) return jsonError(404, "not_found", "Segment not found");

  const slug = segment.slug;
  const name = segment.name;

  await SegmentModel.findByIdAndDelete(id);

  // Remove tag from users
  await UserModel.updateMany(
    { role: "client" },
    { $pull: { segments: { $in: [slug, name, slug.toLowerCase(), name.toLowerCase()] } } }
  );

  await audit({
    actorId: user.id,
    actorEmail: user.email,
    action: "segments.delete",
    entityType: "Segment",
    entityId: id,
    before: segment.toObject(),
  });

  return NextResponse.json({ success: true, deletedId: id });
});
