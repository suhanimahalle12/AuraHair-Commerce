import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDb } from "@backend/lib/db";
import { parseBody, withErrorHandling } from "@/lib/api";
import { requireAdminApi } from "@/lib/admin/apiGuard";
import { audit } from "@/lib/admin/audit";
import { SupportTicketModel, SUPPORT_TICKET_STATUSES, SUPPORT_TICKET_PRIORITIES } from "@backend/models";

export const dynamic = "force-dynamic";

const createSchema = z.object({
  subject: z.string().min(3).max(200),
  customerName: z.string().min(1).max(160),
  customerEmail: z.string().email(),
  priority: z.enum(SUPPORT_TICKET_PRIORITIES).optional(),
  message: z.string().min(2).max(5000),
});

/** Internal support-case log (Users & Access → Support). Admin-created; not storefront-facing. */
export const GET = withErrorHandling("admin/support-tickets/list", async (request: Request) => {
  const { user, response } = await requireAdminApi("admin");
  if (!user) return response;

  const url = new URL(request.url);
  const q = url.searchParams.get("q")?.trim();
  const status = url.searchParams.get("status")?.trim();

  await connectDb();
  const filter: Record<string, unknown> = {};
  if (status && (SUPPORT_TICKET_STATUSES as readonly string[]).includes(status)) filter.status = status;
  if (q) {
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ subject: rx }, { customerName: rx }, { customerEmail: rx }];
  }

  const docs = await SupportTicketModel.find(filter)
    .sort({ updatedAt: -1 })
    .limit(300)
    .select("subject customerName customerEmail priority status createdAt updatedAt messages")
    .lean();

  const items = docs.map((d) => ({
    id: String(d._id),
    subject: d.subject,
    customerName: d.customerName,
    customerEmail: d.customerEmail,
    priority: d.priority,
    status: d.status,
    messageCount: d.messages.length,
    lastMessageAt: d.messages.at(-1)?.createdAt ?? d.createdAt,
    createdAt: d.createdAt,
  }));
  return NextResponse.json({ items });
});

export const POST = withErrorHandling("admin/support-tickets/create", async (request: Request) => {
  const { user, response } = await requireAdminApi("admin");
  if (!user) return response;

  const { data, response: bad } = await parseBody(request, createSchema);
  if (bad) return bad;

  await connectDb();
  const doc = await SupportTicketModel.create({
    subject: data.subject,
    customerName: data.customerName,
    customerEmail: data.customerEmail,
    priority: data.priority ?? "normal",
    status: "open",
    createdBy: user.id,
    messages: [
      {
        body: data.message,
        visibility: "public",
        authorId: user.id,
        authorEmail: user.email,
        createdAt: new Date(),
      },
    ],
  });

  await audit({
    actorId: user.id,
    actorEmail: user.email,
    action: "support-tickets.create",
    entityType: "SupportTicket",
    entityId: String(doc._id),
  });

  return NextResponse.json({ item: doc.toObject() }, { status: 201 });
});
