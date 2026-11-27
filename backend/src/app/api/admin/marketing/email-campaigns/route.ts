import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDb } from "@backend/lib/db";
import { parseBody, withErrorHandling } from "@/lib/api";
import { requireAdminApi } from "@/lib/admin/apiGuard";
import { audit } from "@/lib/admin/audit";
import { EmailCampaignModel } from "@backend/models";

export const dynamic = "force-dynamic";

const campaignSchema = z.object({
  name: z.string().trim().min(1),
  subject: z.string().trim().min(1),
  previewText: z.string().optional().default(""),
  body: z.string().optional().default(""),
  bannerImage: z.string().optional().default(""),
  ctaText: z.string().optional().default("Explore Ritual →"),
  ctaLink: z.string().optional().default("/shop"),
  template: z.string().optional().default("Default Ritual Template"),
  audience: z.string().optional().default("All Subscribers"),
  targetSegment: z.string().optional().default(""),
  status: z.enum(["draft", "scheduled", "sending", "sent", "failed"]).optional().default("draft"),
  scheduledAt: z.string().optional().nullable(),
});

export const GET = withErrorHandling("admin/marketing/email-campaigns/list", async (request: Request) => {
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
    filter.$or = [{ name: rx }, { subject: rx }, { audience: rx }];
  }

  const items = await EmailCampaignModel.find(filter).sort({ createdAt: -1 }).lean();
  return NextResponse.json({ items });
});

export const POST = withErrorHandling("admin/marketing/email-campaigns/create", async (request: Request) => {
  const { user, response } = await requireAdminApi("admin");
  if (response) return response;

  const { data, response: bad } = await parseBody(request, campaignSchema);
  if (bad) return bad;

  await connectDb();
  const created = await EmailCampaignModel.create({
    ...data,
    scheduledAt: data.scheduledAt ? new Date(data.scheduledAt) : undefined,
    createdBy: user?.name || user?.email || "Admin",
    analytics: {
      totalTargeted: 0,
      delivered: 0,
      opened: 0,
      clicked: 0,
      bounced: 0,
      failed: 0,
    },
  });

  await audit({
    actorId: user.id,
    actorEmail: user.email,
    action: "email_campaigns.create",
    entityType: "EmailCampaign",
    entityId: String(created._id),
    after: created.toObject(),
  });

  return NextResponse.json({ item: created }, { status: 201 });
});
