import { NextResponse } from "next/server";
import { connectDb } from "@backend/lib/db";
import { withErrorHandling } from "@/lib/api";
import { requireAdminApi } from "@/lib/admin/apiGuard";
import { ReviewModel, REVIEW_STATUSES } from "@backend/models";

export const dynamic = "force-dynamic";

export const GET = withErrorHandling("admin/reviews/list", async (request: Request) => {
  const { user, response } = await requireAdminApi("admin");
  if (!user) return response;

  const status = new URL(request.url).searchParams.get("status");
  await connectDb();
  const filter =
    status && (REVIEW_STATUSES as readonly string[]).includes(status) ? { status } : {};
  const items = await ReviewModel.find(filter)
    .sort({ createdAt: -1 })
    .limit(200)
    .populate({ path: "product", select: "name slug" })
    .lean();
  return NextResponse.json({ items });
});
