import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { env } from "@/lib/env";

export const dynamic = "force-dynamic";

/**
 * Cache purge hook for the split-app architecture.
 *
 * Storefront pages are rendered (and ISR-cached) by THIS process, but all
 * admin mutations run in the backend process on port 8000 — its
 * `revalidatePath()` calls cannot touch this app's cache. After every admin
 * write, the backend POSTs here (see backend/lib/admin/revalidate.ts) so
 * "admin edit → live storefront change without a deploy" (CLAUDE.md Phase 5)
 * holds across the process boundary.
 *
 * This route MUST live in the frontend app: filesystem routes win over the
 * /api/* → backend rewrite, so it is served locally and never proxied.
 */
export async function POST(request: Request) {
  const secret = request.headers.get("x-revalidate-secret");
  if (!secret || secret !== env().NEXTAUTH_SECRET) {
    return NextResponse.json(
      { error: { code: "unauthorized", message: "Invalid revalidation secret" } },
      { status: 401 },
    );
  }
  revalidatePath("/", "layout");
  return NextResponse.json({ revalidated: true, at: new Date().toISOString() });
}
