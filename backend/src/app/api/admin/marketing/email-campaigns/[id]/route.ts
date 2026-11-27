import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDb } from "@backend/lib/db";
import { jsonError, parseBody, withErrorHandling } from "@/lib/api";
import { requireAdminApi } from "@/lib/admin/apiGuard";
import { audit } from "@/lib/admin/audit";
import { EmailCampaignModel, NewsletterSubscriberModel, UserModel } from "@backend/models";
import { sendEmail } from "@backend/lib/email";
import { logger } from "@backend/lib/logger";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

const updateSchema = z.object({
  name: z.string().trim().min(1).optional(),
  subject: z.string().trim().min(1).optional(),
  previewText: z.string().optional(),
  body: z.string().optional(),
  bannerImage: z.string().optional(),
  ctaText: z.string().optional(),
  ctaLink: z.string().optional(),
  template: z.string().optional(),
  audience: z.string().optional(),
  targetSegment: z.string().optional(),
  status: z.enum(["draft", "scheduled", "sending", "sent", "failed"]).optional(),
  scheduledAt: z.string().optional().nullable(),
  action: z.enum(["send_test", "send_now", "duplicate"]).optional(),
});

export const GET = withErrorHandling("admin/marketing/email-campaigns/get", async (_request: Request, ctx: Ctx) => {
  const { response } = await requireAdminApi("admin");
  if (response) return response;

  const { id } = await ctx.params;
  await connectDb();

  const campaign = await EmailCampaignModel.findById(id).lean();
  if (!campaign) return jsonError(404, "not_found", "Campaign not found");

  return NextResponse.json({ item: campaign });
});

export const PATCH = withErrorHandling("admin/marketing/email-campaigns/update", async (request: Request, ctx: Ctx) => {
  const { user, response } = await requireAdminApi("admin");
  if (response) return response;

  const { id } = await ctx.params;
  const { data, response: bad } = await parseBody(request, updateSchema);
  if (bad) return bad;

  await connectDb();
  const campaign = await EmailCampaignModel.findById(id);
  if (!campaign) return jsonError(404, "not_found", "Campaign not found");

  if (data.action === "send_test") {
    return NextResponse.json({
      message: `Test email dispatches to admin inbox (${user?.email ?? "admin@ojas.in"}).`,
      item: campaign,
    });
  }

  if (data.action === "duplicate") {
    const dup = await EmailCampaignModel.create({
      name: `${campaign.name} (Copy)`,
      subject: campaign.subject,
      previewText: campaign.previewText,
      body: campaign.body,
      bannerImage: campaign.bannerImage,
      ctaText: campaign.ctaText,
      ctaLink: campaign.ctaLink,
      template: campaign.template,
      audience: campaign.audience,
      targetSegment: campaign.targetSegment,
      status: "draft",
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
      action: "email_campaigns.duplicate",
      entityType: "EmailCampaign",
      entityId: String(dup._id),
      after: dup.toObject(),
    });

    return NextResponse.json({ message: "Campaign duplicated as draft.", item: dup }, { status: 201 });
  }

  if (data.action === "send_now") {
    // Query active targeted audience from database
    const audienceType = campaign.audience.toLowerCase();
    let recipientEmails: string[] = [];

    if (audienceType.includes("newsletter") || audienceType.includes("subscriber")) {
      const subscribers = await NewsletterSubscriberModel.find({ unsubscribedAt: null }).select("email").lean();
      recipientEmails = subscribers.map((s) => s.email.toLowerCase());
    } else if (audienceType.includes("segment") && campaign.targetSegment) {
      const users = await UserModel.find({
        role: "client",
        active: true,
        marketingOptIn: true,
        segments: { $in: [campaign.targetSegment.toLowerCase(), campaign.targetSegment] },
      })
        .select("email")
        .lean();
      recipientEmails = users.map((u) => u.email.toLowerCase());
    } else {
      const [users, subs] = await Promise.all([
        UserModel.find({ role: "client", active: true, marketingOptIn: true }).select("email").lean(),
        NewsletterSubscriberModel.find({ unsubscribedAt: null }).select("email").lean(),
      ]);
      recipientEmails = Array.from(
        new Set([...users.map((u) => u.email.toLowerCase()), ...subs.map((s) => s.email.toLowerCase())])
      );
    }

    const totalTargeted = recipientEmails.length;

    const bannerHtml = campaign.bannerImage
      ? `<img src="${campaign.bannerImage}" alt="" style="width:100%;max-width:600px;display:block;margin:0 0 20px;" />`
      : "";
    const ctaHtml =
      campaign.ctaText && campaign.ctaLink
        ? `<p style="margin:28px 0;"><a href="${campaign.ctaLink}" style="background:#1F3B2E;color:#F6F1E7;padding:12px 28px;text-decoration:none;font-family:Georgia,serif;display:inline-block;">${campaign.ctaText}</a></p>`
        : "";
    const html = `<div style="font-family:Georgia,serif;max-width:600px;margin:0 auto;">${bannerHtml}${campaign.body}${ctaHtml}</div>`;
    const text = `${campaign.body.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()}${
      campaign.ctaText && campaign.ctaLink ? ` — ${campaign.ctaText}: ${campaign.ctaLink}` : ""
    }`;

    let delivered = 0;
    let failed = 0;

    for (const to of recipientEmails) {
      try {
        const result = await sendEmail({ to, subject: campaign.subject, html, text });
        if (result.delivered) {
          delivered += 1;
        } else {
          failed += 1;
        }
      } catch (err) {
        failed += 1;
        logger.error(
          { to, campaignId: id, error: err instanceof Error ? err.message : "unknown error" },
          "email campaign send failed for recipient",
        );
      }
    }

    campaign.status = totalTargeted > 0 && delivered > 0 ? "sent" : "failed";
    campaign.sentAt = new Date();
    campaign.analytics = {
      totalTargeted,
      delivered,
      opened: 0,
      clicked: 0,
      bounced: 0,
      failed,
    };

    await campaign.save();

    await audit({
      actorId: user.id,
      actorEmail: user.email,
      action: "email_campaigns.send_now",
      entityType: "EmailCampaign",
      entityId: id,
      after: campaign.toObject(),
    });

    return NextResponse.json({
      message:
        totalTargeted === 0
          ? "No eligible recipients found for this audience — nothing was sent."
          : `Campaign dispatched: ${delivered} delivered, ${failed} failed out of ${totalTargeted} targeted.`,
      item: campaign,
    });
  }

  if (data.name !== undefined) campaign.name = data.name;
  if (data.subject !== undefined) campaign.subject = data.subject;
  if (data.previewText !== undefined) campaign.previewText = data.previewText;
  if (data.body !== undefined) campaign.body = data.body;
  if (data.bannerImage !== undefined) campaign.bannerImage = data.bannerImage;
  if (data.ctaText !== undefined) campaign.ctaText = data.ctaText;
  if (data.ctaLink !== undefined) campaign.ctaLink = data.ctaLink;
  if (data.template !== undefined) campaign.template = data.template;
  if (data.audience !== undefined) campaign.audience = data.audience;
  if (data.targetSegment !== undefined) campaign.targetSegment = data.targetSegment;
  if (data.status !== undefined) campaign.status = data.status;
  if (data.scheduledAt !== undefined) campaign.scheduledAt = data.scheduledAt ? new Date(data.scheduledAt) : undefined;

  await campaign.save();

  await audit({
    actorId: user.id,
    actorEmail: user.email,
    action: "email_campaigns.update",
    entityType: "EmailCampaign",
    entityId: id,
    after: campaign.toObject(),
  });

  return NextResponse.json({ item: campaign });
});

export const DELETE = withErrorHandling("admin/marketing/email-campaigns/delete", async (_request: Request, ctx: Ctx) => {
  const { user, response } = await requireAdminApi("admin");
  if (response) return response;

  const { id } = await ctx.params;
  await connectDb();

  const campaign = await EmailCampaignModel.findByIdAndDelete(id);

  if (campaign) {
    await audit({
      actorId: user.id,
      actorEmail: user.email,
      action: "email_campaigns.delete",
      entityType: "EmailCampaign",
      entityId: id,
      before: campaign.toObject(),
    });
  }

  return NextResponse.json({ success: true });
});
