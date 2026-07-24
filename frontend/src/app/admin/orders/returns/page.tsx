import Link from "next/link";

/**
 * Orders → Returns. There's no separate return/RMA workflow or status in the
 * order state machine today (CLAUDE.md §5 ORDER_STATUSES) — only cancellation
 * and refund. This page is a placeholder for that future module.
 */
export default function OrderReturnsAdminPage() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-display text-3xl font-500 text-oj-forest">Returns</h1>
      <p className="max-w-xl font-body text-sm font-300 text-oj-ink/70">
        A dedicated returns/RMA workflow isn&apos;t built yet — orders today move straight from
        cancellation or refund, without a separate return-in-transit stage. This page is a
        placeholder for that future module.
      </p>
      <div className="flex gap-6">
        <Link href="/admin/orders?status=refunded" className="font-body text-sm text-oj-forest underline-offset-4 hover:text-oj-gold hover:underline">
          View refunded orders →
        </Link>
        <Link href="/admin/cms/policies" className="font-body text-sm text-oj-forest underline-offset-4 hover:text-oj-gold hover:underline">
          Edit the Returns policy page →
        </Link>
      </div>
    </div>
  );
}
