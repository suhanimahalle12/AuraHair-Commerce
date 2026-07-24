/** Settings → Backup & Restore. No in-app backup/export/restore tooling exists — this is a placeholder for that future module. */
export default function BackupSettingsPage() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-display text-3xl font-500 text-oj-forest">Backup &amp; restore</h1>
      <p className="max-w-xl font-body text-sm font-300 text-oj-ink/70">
        In-app database backup/restore isn&apos;t built yet — MongoDB is backed up at the
        infrastructure layer today. This page is a placeholder for that future module.
      </p>
    </div>
  );
}
