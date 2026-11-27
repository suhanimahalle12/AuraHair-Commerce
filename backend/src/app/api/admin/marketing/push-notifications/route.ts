import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDb } from "@backend/lib/db";
import { parseBody, withErrorHandling } from "@/lib/api";
import { requireAdminApi } from "@/lib/admin/apiGuard";
import { audit } from "@/lib/admin/audit";
import { PushNotificationModel } from "@backend/models";

export const dynamic = "force-dynamic";

const pushSchema = z.object({
  title: z.string().trim().min(1),
  message: z.string().trim().min(1),
  bannerImage: z.string().optional().default(""),
  ctaText: z.string().optional().default("View Offer"),
  landingUrl: z.string().optional().default("/shop"),
  targetAudience: z.string().optional().default("All App Users"),
  targetSegment: z.string().optional().default(""),
  status: z.enum(["draft", "scheduled", "sending", "sent", "failed"]).optional().default("draft"),
  scheduledAt: z.string().optional().nullable(),
});

export const GET = withErrorHandling("admin/marketing/push-notifications/list", async (request: Request) => {
  const { response } = await requireAdminApi("admin");
  if (response) return response;

  await connectDb();

  const url = new URL(request.url);
  const q = url.searchParams.get("q")?.trim();
  const status = url.searchParams.get("status")?.trim();

  const filter: Record<string, unknown> = {};
  if (status && status !== "all") filter.status = status;
  if (q) {
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ title: rx }, { message: rx }, { targetAudience: rx }];
  }

  const items = await PushNotificationModel.find(filter).sort({ createdAt: -1 }).lean();
  return NextResponse.json({ items });
});

export const POST = withErrorHandling("admin/marketing/push-notifications/create", async (request: Request) => {
  const { user, response } = await requireAdminApi("admin");
  if (response) return response;

  const { data, response: bad } = await parseBody(request, pushSchema);
  if (bad) return bad;

  await connectDb();
  const created = await PushNotificationModel.create({
    ...data,
    scheduledAt: data.scheduledAt ? new Date(data.scheduledAt) : undefined,
    analytics: {
      totalSent: 0,
      delivered: 0,
      failed: 0,
      opened: 0,
      clicked: 0,
    },
  });

  await audit({
    actorId: user.id,
    actorEmail: user.email,
    action: "push_notifications.create",
    entityType: "PushNotification",
    entityId: String(created._id),
    after: created.toObject(),
  });

  return NextResponse.json({ item: created }, { status: 201 });
});
