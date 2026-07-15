import { NextResponse } from "next/server";
import { withErrorHandling } from "@/lib/api";
import { requireAdminApi } from "@/lib/admin/apiGuard";
import { listSeoPages } from "@/lib/admin/seoCenter";

export const dynamic = "force-dynamic";

/** The Control Center page-picker tree with per-page checklist status. */
export const GET = withErrorHandling("admin/seo/pages", async () => {
  const { user, response } = await requireAdminApi("support");
  if (!user) return response;
  return NextResponse.json({ groups: await listSeoPages() });
});
