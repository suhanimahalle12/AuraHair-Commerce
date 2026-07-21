import { NextResponse } from "next/server";
import { connectDb } from "@backend/lib/db";
import { withErrorHandling } from "@/lib/api";
import { requireAdminApi } from "@/lib/admin/apiGuard";
import { OrderModel, UserModel } from "@backend/models";

export const dynamic = "force-dynamic";

const SETTLED = ["paid", "processing", "shipped", "delivered"];

interface CustomerRow {
  id: string;
  name: string;
  email: string;
  createdAt: Date;
  segments: string[];
  orderCount: number;
  ltvPaise: number;
}

async function customerRows(q?: string, segment?: string): Promise<CustomerRow[]> {
  await connectDb();
  const filter: Record<string, unknown> = { role: "client" };
  if (segment) filter.segments = segment;
  if (q) {
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ name: rx }, { email: rx }];
  }
  const users = await UserModel.find(filter)
    .sort({ createdAt: -1 })
    .limit(500)
    .select("name email createdAt segments")
    .lean();

  // LTV = lifetime value across settled orders (CLAUDE.md §4 Customers).
  const stats = await OrderModel.aggregate<{ _id: unknown; count: number; total: number }>([
    { $match: { user: { $in: users.map((u) => u._id) }, status: { $in: SETTLED } } },
    { $group: { _id: "$user", count: { $sum: 1 }, total: { $sum: "$amounts.totalPaise" } } },
  ]);
  const byUser = new Map(stats.map((s) => [String(s._id), s]));

  return users.map((u) => ({
    id: String(u._id),
    name: u.name,
    email: u.email,
    createdAt: u.createdAt,
    segments: u.segments ?? [],
    orderCount: byUser.get(String(u._id))?.count ?? 0,
    ltvPaise: byUser.get(String(u._id))?.total ?? 0,
  }));
}

function toCsv(rows: CustomerRow[]): string {
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const lines = [
    "name,email,joined,segments,orders,ltv_rupees",
    ...rows.map((r) =>
      [
        esc(r.name),
        esc(r.email),
        new Date(r.createdAt).toISOString().slice(0, 10),
        esc(r.segments.join("|")),
        String(r.orderCount),
        (r.ltvPaise / 100).toFixed(2),
      ].join(","),
    ),
  ];
  return lines.join("\r\n");
}

export const GET = withErrorHandling("admin/customers/list", async (request: Request) => {
  const { user, response } = await requireAdminApi("admin");
  if (!user) return response;

  const url = new URL(request.url);
  const rows = await customerRows(
    url.searchParams.get("q")?.trim() || undefined,
    url.searchParams.get("segment")?.trim() || undefined,
  );

  if (url.searchParams.get("format") === "csv") {
    return new NextResponse(toCsv(rows), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="ojas-customers-${new Date().toISOString().slice(0, 10)}.csv"`,
      },
    });
  }
  return NextResponse.json({ items: rows });
});
