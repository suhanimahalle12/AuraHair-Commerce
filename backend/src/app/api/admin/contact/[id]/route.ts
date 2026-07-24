import { NextResponse } from "next/server";
import { z } from "zod";
import { Types } from "mongoose";
import { connectDb } from "@backend/lib/db";
import { jsonError, parseBody, withErrorHandling } from "@/lib/api";
import { requireAdminApi } from "@/lib/admin/apiGuard";
import { audit } from "@/lib/admin/audit";
import { sendEmail } from "@/lib/email";
import { logger } from "@/lib/logger";
import { ContactSubmissionModel, CONTACT_STATUSES } from "@backend/models";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

const patchSchema = z
  .object({
    status: z.enum(CONTACT_STATUSES).optional(),
    /** When present, the reply is emailed to the submitter and status → responded. */
    reply: z.string().trim().min(2).max(5000).optional(),
  })
  .refine((d) => d.status || d.reply, { message: "Nothing to update" });

/** Mark read/responded or send an email reply to the enquirer. */
export const PATCH = withErrorHandling("admin/contact/update", async (request: Request, ctx: Ctx) => {
  const { user, response } = await requireAdminApi("admin");
  if (!user) return response;
  const { id } = await ctx.params;
  if (!Types.ObjectId.isValid(id)) return jsonError(404, "not_found", "Not found");

  const { data, response: bad } = await parseBody(request, patchSchema);
  if (bad) return bad;

  await connectDb();
  const submission = await ContactSubmissionModel.findById(id);
  if (!submission) return jsonError(404, "not_found", "Not found");

  let replyDelivered: boolean | undefined;
  if (data.reply) {
    try {
      const result = await sendEmail({
        to: submission.email,
        subject: `Re: ${submission.subject || "Your message to OJAS"}`,
        text: `${data.reply}\n\n— The OJAS atelier\n\nIn reply to your message:\n${submission.message}`,
        html: `<p>${data.reply.replace(/\n/g, "<br/>")}</p><p>— The OJAS atelier</p><hr/><p style="color:#888"><em>In reply to your message:</em><br/>${submission.message.replace(/\n/g, "<br/>")}</p>`,
      });
      replyDelivered = result.delivered;
    } catch (err) {
      logger.error({ err, submissionId: id }, "contact reply email failed");
      return jsonError(502, "email_failed", "The reply could not be sent — check the email settings.");
    }
    submission.status = "responded";
    submission.respondedBy = new Types.ObjectId(user.id);
  }
  if (data.status) {
    submission.status = data.status;
    if (data.status === "responded") submission.respondedBy = new Types.ObjectId(user.id);
  }
  await submission.save();

  await audit({
    actorId: user.id,
    actorEmail: user.email,
    action: data.reply ? "contact.reply" : `contact.status.${submission.status}`,
    entityType: "ContactSubmission",
    entityId: id,
  });
  return NextResponse.json({ item: submission.toObject(), ...(data.reply ? { replyDelivered } : {}) });
});

export const DELETE = withErrorHandling("admin/contact/delete", async (_request: Request, ctx: Ctx) => {
  const { user, response } = await requireAdminApi("admin");
  if (!user) return response;
  const { id } = await ctx.params;
  if (!Types.ObjectId.isValid(id)) return jsonError(404, "not_found", "Not found");

  await connectDb();
  const submission = await ContactSubmissionModel.findByIdAndDelete(id).lean();
  if (!submission) return jsonError(404, "not_found", "Not found");

  await audit({
    actorId: user.id,
    actorEmail: user.email,
    action: "contact.delete",
    entityType: "ContactSubmission",
    entityId: id,
    before: { name: submission.name, email: submission.email, subject: submission.subject },
  });
  return NextResponse.json({ deleted: true });
});
