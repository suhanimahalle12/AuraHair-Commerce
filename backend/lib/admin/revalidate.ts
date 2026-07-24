import { revalidatePath } from "next/cache";
import { env } from "@/lib/env";
import { logger } from "@/lib/logger";

/**
 * Admin edits must reflect on the live storefront without a deploy
 * (CLAUDE.md Phase 5 checklist). ISR pages are purged wholesale — at this
 * store's traffic, correctness beats cache granularity (DECISIONS.md).
 *
 * Split-app note: storefront pages are rendered and cached by the FRONTEND
 * process (NEXT_PUBLIC_SITE_URL), not this one. `revalidatePath` here only
 * clears this process's cache, so we also ping the frontend's /api/revalidate
 * route — fire-and-forget, authenticated with the shared NEXTAUTH_SECRET.
 */
export function revalidateStorefront(): void {
  revalidatePath("/", "layout");

  const e = env();
  void fetch(`${e.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "")}/api/revalidate`, {
    method: "POST",
    headers: { "x-revalidate-secret": e.NEXTAUTH_SECRET },
  }).then(
    (res) => {
      if (!res.ok) {
        logger.error({ status: res.status }, "frontend cache revalidation returned non-OK");
      }
    },
    (err) => {
      logger.error({ err }, "frontend cache revalidation ping failed");
    },
  );
}
