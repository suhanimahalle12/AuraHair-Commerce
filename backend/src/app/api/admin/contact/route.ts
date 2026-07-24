import { NextResponse } from "next/server";
import { connectDb } from "@backend/lib/db";
import { withErrorHandling } from "@/lib/api";
import { requireAdminApi } from "@/lib/admin/apiGuard";
import { ContactSubmissionModel, CONTACT_STATUSES, type ContactStatus } from "@backend/models";

export const dynamic = "force-dynamic";

interface SubmissionRow {
  id: string;
  name: string;
  email: string;
  phone?: string;
  subject?: string;
  message: string;
  status: ContactStatus;
  createdAt: Date;
}

async function submissionRows(q?: string, status?: string): Promise<SubmissionRow[]> {
  await connectDb();
  const filter: Record<string, unknown> = {};
  if (status && (CONTACT_STATUSES as readonly string[]).includes(status)) filter.status = status;
  if (q) {
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ name: rx }, { email: rx }, { subject: rx }, { message: rx }];
  }
  const docs = await ContactSubmissionModel.find(filter).sort({ createdAt: -1 }).limit(500).lean();
  return docs.map((d) => ({
    id: String(d._id),
    name: d.name,
    email: d.email,
    phone: d.phone,
    subject: d.subject,
    message: d.message,
    status: d.status,
    createdAt: d.createdAt,
  }));
}

function toCsv(rows: SubmissionRow[]): string {
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const lines = [
    "name,email,phone,subject,message,status,received",
    ...rows.map((r) =>
      [
        esc(r.name),
        esc(r.email),
        esc(r.phone ?? ""),
        esc(r.subject ?? ""),
        esc(r.message),
        r.status,
        new Date(r.createdAt).toISOString(),
      ].join(","),
    ),
  ];
  return lines.join("\r\n");
}

/** Contact inbox (Bug sheet #6): every storefront contact-form submission. */
export const GET = withErrorHandling("admin/contact/list", async (request: Request) => {
  const { user, response } = await requireAdminApi("admin");
  if (!user) return response;

  const url = new URL(request.url);
  const rows = await submissionRows(
    url.searchParams.get("q")?.trim() || undefined,
    url.searchParams.get("status")?.trim() || undefined,
  );

  if (url.searchParams.get("format") === "csv") {
    return new NextResponse(toCsv(rows), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="ojas-contact-${new Date().toISOString().slice(0, 10)}.csv"`,
      },
    });
  }
  return NextResponse.json({ items: rows });
});
