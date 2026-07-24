import Link from "next/link";

/** Settings → Security & API. No standalone API-key/2FA management exists — payment keys are already encrypted under Store & payments. */
export default function SecuritySettingsPage() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-display text-3xl font-500 text-oj-forest">Security &amp; API</h1>
      <p className="max-w-xl font-body text-sm font-300 text-oj-ink/70">
        A dedicated security/API-key console (2FA, personal access tokens, IP allowlists) isn&apos;t
        built yet. Payment gateway keys are already stored encrypted at rest under Store &amp;
        payments. This page is a placeholder for that future module.
      </p>
      <Link href="/admin/settings?tab=store" className="font-body text-sm text-oj-forest underline-offset-4 hover:text-oj-gold hover:underline">
        View Store &amp; payments →
      </Link>
    </div>
  );
}
