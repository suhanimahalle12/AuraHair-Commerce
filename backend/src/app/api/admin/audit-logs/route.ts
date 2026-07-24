import { NextResponse } from "next/server";
import { connectDb } from "@backend/lib/db";
import { withErrorHandling } from "@/lib/api";
import { requireAdminApi } from "@/lib/admin/apiGuard";
import { AuditLogModel } from "@backend/models";

export const dynamic = "force-dynamic";

interface LogRow {
  id: string;
  action: string;
  entityType: string;
  entityId?: string;
  actorEmail?: string;
  createdAt: Date;
}

async function logRows(params: {
  q?: string;
  entityType?: string;
  from?: string;
  to?: string;
  limit: number;
}): Promise<LogRow[]> {
  await connectDb();
  const filter: Record<string, unknown> = {};
  if (params.entityType) filter.entityType = params.entityType;
  if (params.from || params.to) {
    const range: Record<string, Date> = {};
    if (params.from) range.$gte = new Date(params.from);
    if (params.to) range.$lte = new Date(params.to);
    filter.createdAt = range;
  }
  if (params.q) {
    const rx = new RegExp(params.q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ action: rx }, { actorEmail: rx }, { entityType: rx }, { entityId: rx }];
  }
  const docs = await AuditLogModel.find(filter)
    .sort({ createdAt: -1 })
    .limit(params.limit)
    .select("action entityType entityId actorEmail createdAt")
    .lean();
  return docs.map((d) => ({
    id: String(d._id),
    action: d.action,
    entityType: d.entityType,
    entityId: d.entityId,
    actorEmail: d.actorEmail,
    createdAt: d.createdAt,
  }));
}

function toCsv(rows: LogRow[]): string {
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const lines = [
    "action,entity_type,entity_id,actor_email,at",
    ...rows.map((r) =>
      [esc(r.action), esc(r.entityType), esc(r.entityId ?? ""), esc(r.actorEmail ?? "system"), new Date(r.createdAt).toISOString()].join(","),
    ),
  ];
  return lines.join("\r\n");
}

/** Every admin action, append-only (Users & Access → Activity Logs / Audit Logs). */
export const GET = withErrorHandling("admin/audit-logs/list", async (request: Request) => {
  const { user, response } = await requireAdminApi("admin");
  if (!user) return response;

  const url = new URL(request.url);
  const rows = await logRows({
    q: url.searchParams.get("q")?.trim() || undefined,
    entityType: url.searchParams.get("entityType")?.trim() || undefined,
    from: url.searchParams.get("from")?.trim() || undefined,
    to: url.searchParams.get("to")?.trim() || undefined,
    limit: Math.min(1000, Math.max(1, Number(url.searchParams.get("limit")) || 200)),
  });

  if (url.searchParams.get("format") === "csv") {
    return new NextResponse(toCsv(rows), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="ojas-audit-log-${new Date().toISOString().slice(0, 10)}.csv"`,
      },
    });
  }

  const entityTypes = await AuditLogModel.distinct("entityType");
  return NextResponse.json({ items: rows, entityTypes: entityTypes.sort() });
});
