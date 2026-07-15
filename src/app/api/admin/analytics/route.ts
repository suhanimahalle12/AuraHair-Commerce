import { NextResponse } from "next/server";
import { withErrorHandling } from "@/lib/api";
import { requireAdminApi } from "@/lib/admin/apiGuard";
import { getAnalytics } from "@/lib/admin/analytics";

export const dynamic = "force-dynamic";

export const GET = withErrorHandling("admin/analytics", async (request: Request) => {
  const { user, response } = await requireAdminApi("support");
  if (!user) return response;

  const days = Math.min(365, Math.max(7, Number(new URL(request.url).searchParams.get("days")) || 30));
  return NextResponse.json(await getAnalytics(days));
});
