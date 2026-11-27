import { NextResponse } from "next/server";
import { connectDb } from "@backend/lib/db";
import { withErrorHandling } from "@/lib/api";
import { requireAdminApi } from "@/lib/admin/apiGuard";
import { ReturnRequestModel } from "@backend/models";

export const dynamic = "force-dynamic";

export const GET = withErrorHandling("admin/returns/list", async () => {
  const { response } = await requireAdminApi("admin");
  if (response) return response;

  await connectDb();
  const items = await ReturnRequestModel.find().sort({ createdAt: -1 }).lean();
  return NextResponse.json({ items });
});
