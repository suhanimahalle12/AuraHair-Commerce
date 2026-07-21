import { revalidatePath } from "next/cache";

/**
 * Admin edits must reflect on the live storefront without a deploy
 * (CLAUDE.md Phase 5 checklist). ISR pages are purged wholesale — at this
 * store's traffic, correctness beats cache granularity (DECISIONS.md).
 */
export function revalidateStorefront(): void {
  revalidatePath("/", "layout");
}
