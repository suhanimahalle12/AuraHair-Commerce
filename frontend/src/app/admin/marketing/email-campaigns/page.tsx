import Link from "next/link";

/** Marketing → Email Campaigns. Not yet a real module — transactional email exists (order/account), but no campaign/broadcast system. */
export default function EmailCampaignsAdminPage() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-display text-3xl font-500 text-oj-forest">Email campaigns</h1>
      <p className="max-w-xl font-body text-sm font-300 text-oj-ink/70">
        Marketing broadcast emails aren&apos;t built yet — today the store only sends transactional
        email (order confirmations, password resets). This page is a placeholder for that future
        module. Newsletter subscribers are already collected and exportable.
      </p>
      <Link href="/admin/newsletter" className="font-body text-sm text-oj-forest underline-offset-4 hover:text-oj-gold hover:underline">
        View newsletter subscribers →
      </Link>
    </div>
  );
}
