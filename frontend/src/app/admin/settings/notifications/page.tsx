import Link from "next/link";

/**
 * Settings → Notifications. Configurable notification preferences (which
 * alerts go to which admin, digest frequency, etc.) aren't built — today
 * low-stock/order/review signals are always-on and live at Users & Access →
 * System Notifications instead of being a settings toggle.
 */
export default function NotificationSettingsPage() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-display text-3xl font-500 text-oj-forest">Notification settings</h1>
      <p className="max-w-xl font-body text-sm font-300 text-oj-ink/70">
        Per-admin notification preferences aren&apos;t built yet — low-stock, order and review
        signals are always-on today. This page is a placeholder for that future module.
      </p>
      <Link href="/admin/notifications" className="font-body text-sm text-oj-forest underline-offset-4 hover:text-oj-gold hover:underline">
        View live system notifications →
      </Link>
    </div>
  );
}
