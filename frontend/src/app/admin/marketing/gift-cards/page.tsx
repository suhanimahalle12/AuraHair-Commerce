import Link from "next/link";

/** Marketing → Gift Cards. Not yet a real module — no GiftCard collection exists (CLAUDE.md §5). */
export default function GiftCardsAdminPage() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-display text-3xl font-500 text-oj-forest">Gift cards</h1>
      <p className="max-w-xl font-body text-sm font-300 text-oj-ink/70">
        Gift cards aren&apos;t built yet — there&apos;s no gift-card model or checkout redemption flow
        in the store today. This page is a placeholder for that future module.
      </p>
      <Link href="/admin/marketing" className="font-body text-sm text-oj-forest underline-offset-4 hover:text-oj-gold hover:underline">
        ← Back to Marketing overview
      </Link>
    </div>
  );
}
