import { NextResponse } from "next/server";
import { jsonError, withErrorHandling } from "@/lib/api";
import { requireAdminApi } from "@/lib/admin/apiGuard";
import { normalizePath, resolveRedirect } from "@/lib/redirects";

export const dynamic = "force-dynamic";

/** "Test this redirect" (§7A): resolves a path through the live redirect map. */
export const GET = withErrorHandling("admin/seo/redirect-test", async (request: Request) => {
  const { user, response } = await requireAdminApi("support");
  if (!user) return response;

  const path = new URL(request.url).searchParams.get("path");
  if (!path || !path.startsWith("/")) {
    return jsonError(400, "validation_error", "Provide a path starting with /");
  }

  const hit = await resolveRedirect(path);
  return NextResponse.json({
    path: normalizePath(path),
    matched: Boolean(hit),
    ...(hit ? { toPath: hit.toPath, statusCode: hit.statusCode } : {}),
  });
});
