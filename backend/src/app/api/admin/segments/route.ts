import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDb } from "@backend/lib/db";
import { jsonError, parseBody, withErrorHandling } from "@/lib/api";
import { requireAdminApi } from "@/lib/admin/apiGuard";
import { audit } from "@/lib/admin/audit";
import { SegmentModel, UserModel } from "@backend/models";
import { ensureDefaultSegments, syncAllCustomerSegments } from "@backend/lib/segments/segmentEngine";

export const dynamic = "force-dynamic";

export const GET = withErrorHandling("admin/segments/list", async (request: Request) => {
  const { user, response } = await requireAdminApi("admin");
  if (!user) return response;

  await connectDb();
  await ensureDefaultSegments();

  const url = new URL(request.url);
  const q = url.searchParams.get("q")?.trim();
  const status = url.searchParams.get("status")?.trim();
  const type = url.searchParams.get("type")?.trim();

  const filter: Record<string, unknown> = {};
  if (status && status !== "all") filter.status = status;
  if (type && type !== "all") filter.type = type;
  if (q) {
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ name: rx }, { slug: rx }, { description: rx }];
  }

  const segments = await SegmentModel.find(filter).sort({ createdAt: -1 }).lean();

  // Fresh counts per segment
  const segmentsWithCounts = await Promise.all(
    segments.map(async (s) => {
      const count = await UserModel.countDocuments({
        role: "client",
        segments: { $in: [s.slug, s.name, s.slug.toLowerCase(), s.name.toLowerCase()] },
      });
      return { ...s, customerCount: count };
    })
  );

  return NextResponse.json({ items: segmentsWithCounts });
});

const segmentSchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(100)
    .transform((v) => v.toLowerCase().replace(/\s+/g, "-")),
  description: z.string().trim().max(500).default(""),
  type: z.enum(["automated", "manual"]).default("manual"),
  status: z.enum(["active", "inactive"]).default("active"),
  color: z.string().trim().default("#2E4034"),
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
    .default({}),
});

export const POST = withErrorHandling("admin/segments/create", async (request: Request) => {
  const { user, response } = await requireAdminApi("admin");
  if (!user) return response;

  const { data, response: bad } = await parseBody(request, segmentSchema);
  if (bad) return bad;

  await connectDb();
  const existing = await SegmentModel.findOne({ slug: data.slug });
  if (existing) return jsonError(400, "duplicate_slug", "A segment with this slug already exists.");

  const segment = await SegmentModel.create(data);

  await audit({
    actorId: user.id,
    actorEmail: user.email,
    action: "segments.create",
    entityType: "Segment",
    entityId: String(segment._id),
    after: segment.toObject(),
  });

  // Re-evaluate customer segments to pick up new rules
  await syncAllCustomerSegments();

  return NextResponse.json({ segment }, { status: 201 });
});
