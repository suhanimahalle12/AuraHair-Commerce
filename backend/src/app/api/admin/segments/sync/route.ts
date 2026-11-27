import { NextResponse } from "next/server";
import { withErrorHandling } from "@/lib/api";
import { requireAdminApi } from "@/lib/admin/apiGuard";
import { syncAllCustomerSegments } from "@backend/lib/segments/segmentEngine";

export const dynamic = "force-dynamic";

export const POST = withErrorHandling("admin/segments/sync", async () => {
  const { user, response } = await requireAdminApi("admin");
  if (!user) return response;

  await syncAllCustomerSegments();

  return NextResponse.json({ success: true, message: "All customer segments re-evaluated and synchronized successfully." });
});
