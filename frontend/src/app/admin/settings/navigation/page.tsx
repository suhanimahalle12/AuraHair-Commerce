import Link from "next/link";

/** Settings → Navigation. Header/footer nav is currently hardcoded in the storefront chrome, not admin-editable. */
export default function NavigationSettingsPage() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-display text-3xl font-500 text-oj-forest">Navigation</h1>
      <p className="max-w-xl font-body text-sm font-300 text-oj-ink/70">
        Editable header/footer menus aren&apos;t built yet — the storefront nav (Shop, Collections,
        Concerns, Ingredients, The Ritual, Journal) is fixed in code today. This page is a
        placeholder for that future module.
      </p>
      <Link href="/admin/settings?tab=store" className="font-body text-sm text-oj-forest underline-offset-4 hover:text-oj-gold hover:underline">
        ← Back to Settings
      </Link>
    </div>
  );
}
