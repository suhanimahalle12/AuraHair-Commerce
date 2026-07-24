import { NextResponse } from "next/server";
import { z } from "zod";
import { Types } from "mongoose";
import { connectDb } from "@backend/lib/db";
import { jsonError, parseBody, withErrorHandling } from "@/lib/api";
import { requireAdminApi } from "@/lib/admin/apiGuard";
import { audit } from "@/lib/admin/audit";
import { sendEmail } from "@/lib/email";
import { logger } from "@/lib/logger";
import { SupportTicketModel, SUPPORT_TICKET_STATUSES, SUPPORT_TICKET_PRIORITIES } from "@backend/models";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

const patchSchema = z
  .object({
    status: z.enum(SUPPORT_TICKET_STATUSES).optional(),
    priority: z.enum(SUPPORT_TICKET_PRIORITIES).optional(),
    /** Emailed to the customer and appended as a public message. */
    reply: z.string().trim().min(2).max(5000).optional(),
    /** Appended as an internal-only note — never emailed. */
    note: z.string().trim().min(2).max(5000).optional(),
  })
  .refine((d) => d.status || d.priority || d.reply || d.note, { message: "Nothing to update" });

export const GET = withErrorHandling("admin/support-tickets/get", async (_request: Request, ctx: Ctx) => {
  const { user, response } = await requireAdminApi("admin");
  if (!user) return response;
  const { id } = await ctx.params;
  if (!Types.ObjectId.isValid(id)) return jsonError(404, "not_found", "Not found");

  await connectDb();
  const item = await SupportTicketModel.findById(id).lean();
  if (!item) return jsonError(404, "not_found", "Not found");
  return NextResponse.json({ item });
});

export const PATCH = withErrorHandling("admin/support-tickets/update", async (request: Request, ctx: Ctx) => {
  const { user, response } = await requireAdminApi("admin");
  if (!user) return response;
  const { id } = await ctx.params;
  if (!Types.ObjectId.isValid(id)) return jsonError(404, "not_found", "Not found");

  const { data, response: bad } = await parseBody(request, patchSchema);
  if (bad) return bad;

  await connectDb();
  const ticket = await SupportTicketModel.findById(id);
  if (!ticket) return jsonError(404, "not_found", "Not found");

  let replyDelivered: boolean | undefined;
  if (data.reply) {
    try {
      const result = await sendEmail({
        to: ticket.customerEmail,
        subject: `Re: ${ticket.subject} [Ticket #${String(ticket._id).slice(-6).toUpperCase()}]`,
        text: `${data.reply}\n\n— The OJAS support team`,
        html: `<p>${data.reply.replace(/\n/g, "<br/>")}</p><p>— The OJAS support team</p>`,
      });
      replyDelivered = result.delivered;
    } catch (err) {
      logger.error({ err, ticketId: id }, "support ticket reply email failed");
      return jsonError(502, "email_failed", "The reply could not be sent — check the email settings.");
    }
    ticket.messages.push({
      body: data.reply,
      visibility: "public",
      authorId: new Types.ObjectId(user.id),
      authorEmail: user.email ?? undefined,
      createdAt: new Date(),
    });
    if (ticket.status === "open") ticket.status = "pending";
  }
  if (data.note) {
    ticket.messages.push({
      body: data.note,
      visibility: "internal",
      authorId: new Types.ObjectId(user.id),
      authorEmail: user.email ?? undefined,
      createdAt: new Date(),
    });
  }
  if (data.status) ticket.status = data.status;
  if (data.priority) ticket.priority = data.priority;
  await ticket.save();

  await audit({
    actorId: user.id,
    actorEmail: user.email,
    action: data.reply ? "support-tickets.reply" : data.note ? "support-tickets.note" : `support-tickets.status.${ticket.status}`,
    entityType: "SupportTicket",
    entityId: id,
  });

  return NextResponse.json({ item: ticket.toObject(), ...(data.reply ? { replyDelivered } : {}) });
});

export const DELETE = withErrorHandling("admin/support-tickets/delete", async (_request: Request, ctx: Ctx) => {
  const { user, response } = await requireAdminApi("admin");
  if (!user) return response;
  const { id } = await ctx.params;
  if (!Types.ObjectId.isValid(id)) return jsonError(404, "not_found", "Not found");

  await connectDb();
  const doc = await SupportTicketModel.findByIdAndDelete(id).lean();
  if (!doc) return jsonError(404, "not_found", "Not found");

  await audit({
    actorId: user.id,
    actorEmail: user.email,
    action: "support-tickets.delete",
    entityType: "SupportTicket",
    entityId: id,
    before: { subject: doc.subject, customerEmail: doc.customerEmail },
  });
  return NextResponse.json({ deleted: true });
});
