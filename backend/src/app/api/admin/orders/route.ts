import { NextResponse } from "next/server";
import { connectDb } from "@backend/lib/db";
import { withErrorHandling } from "@/lib/api";
import { requireAdminApi } from "@/lib/admin/apiGuard";
import { OrderModel, ORDER_STATUSES } from "@backend/models";

export const dynamic = "force-dynamic";

/** Orders list with status filter + number/email search (CLAUDE.md §4). */
export const GET = withErrorHandling("admin/orders/list", async (request: Request) => {
  const { user, response } = await requireAdminApi("admin");
  if (!user) return response;

  const url = new URL(request.url);
  const q = url.searchParams.get("q")?.trim();
  const status = url.searchParams.get("status");
  const page = Math.max(1, Number(url.searchParams.get("page")) || 1);
  const limit = 50;

  await connectDb();
  const filter: Record<string, unknown> = {};
  if (status && (ORDER_STATUSES as readonly string[]).includes(status)) filter.status = status;
  if (q) {
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ orderNumber: rx }, { email: rx }];
  }

  const [items, total] = await Promise.all([
    OrderModel.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .select("orderNumber email status payment amounts items createdAt")
      .lean(),
    OrderModel.countDocuments(filter),
  ]);
  return NextResponse.json({ items, total, page, pageCount: Math.max(1, Math.ceil(total / limit)) });
});
