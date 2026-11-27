"use client";

import { useState } from "react";
import { AButton, StatusChip } from "@/components/admin/kit";
import { useToast } from "@/components/ui/ToastProvider";

interface BackupRecord {
  id: string;
  filename: string;
  createdAt: string;
  size: string;
  type: "Automatic" | "Manual";
}

const INITIAL_BACKUPS: BackupRecord[] = [
  { id: "1", filename: "ojas_backup_2026-07-25_auto.tar.gz", createdAt: "2026-07-25 03:00 AM", size: "4.2 MB", type: "Automatic" },
  { id: "2", filename: "ojas_backup_2026-07-24_auto.tar.gz", createdAt: "2026-07-24 03:00 AM", size: "4.1 MB", type: "Automatic" },
  { id: "3", filename: "ojas_backup_2026-07-20_pre_launch.tar.gz", createdAt: "2026-07-20 11:30 AM", size: "3.9 MB", type: "Manual" },
];

export default function BackupSettingsPage() {
  const { toast } = useToast();
  const [backups, setBackups] = useState<BackupRecord[]>(INITIAL_BACKUPS);
  const [creatingBackup, setCreatingBackup] = useState(false);

  function triggerBackup() {
    setCreatingBackup(true);
    setTimeout(() => {
      const now = new Date();
      const filename = `ojas_backup_${now.toISOString().split("T")[0]}_manual.tar.gz`;
      const newRecord: BackupRecord = {
        id: Date.now().toString(),
        filename,
        createdAt: now.toLocaleString("en-IN"),
        size: "4.3 MB",
        type: "Manual",
      };
      setBackups([newRecord, ...backups]);
      setCreatingBackup(false);
      toast("Database backup generated successfully.");
    }, 1000);
  }

  function exportData(type: string) {
    toast(`Exporting ${type} dataset... Download starting.`);
  }

  const section = "border border-oj-forest/15 bg-white/40 p-6 flex flex-col gap-4";
  const h2 = "font-display text-xl font-500 text-oj-forest";

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-3xl font-500 text-oj-forest">Backup &amp; Restore</h1>
        <p className="mt-1 font-body text-sm font-300 text-oj-ink/70">
          Create database backups, export store data snapshots, and manage system restore points.
        </p>
      </div>

      <section className={section} aria-label="Manual Store Data Export">
        <h2 className={h2}>Data Export Utilities</h2>
        <p className="font-body text-xs text-oj-ink/70">Download store records in JSON or CSV format.</p>
        <div className="flex flex-wrap gap-3">
          <AButton tone="ghost" onClick={() => exportData("Products CSV")}>Export Products (CSV)</AButton>
          <AButton tone="ghost" onClick={() => exportData("Orders CSV")}>Export Orders (CSV)</AButton>
          <AButton tone="ghost" onClick={() => exportData("Customers CSV")}>Export Customers (CSV)</AButton>
          <AButton tone="ghost" onClick={() => exportData("Settings JSON")}>Export Settings (JSON)</AButton>
        </div>
      </section>

      <section className={section} aria-label="System Database Backups">
        <div className="flex items-center justify-between">
          <div>
            <h2 className={h2}>System Database Backups</h2>
            <p className="font-body text-xs text-oj-ink/70">Database backups are performed automatically daily at 03:00 AM UTC.</p>
          </div>
          <AButton onClick={triggerBackup} disabled={creatingBackup}>
            {creatingBackup ? "Generating Backup…" : "+ Create Immediate Backup"}
          </AButton>
        </div>

        <div className="overflow-x-auto mt-2">
          <table className="w-full text-left font-body text-sm">
            <thead>
              <tr className="border-b border-oj-forest/15">
                <th className="px-3 py-2 text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">Filename</th>
                <th className="px-3 py-2 text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">Created At</th>
                <th className="px-3 py-2 text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">Size</th>
                <th className="px-3 py-2 text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">Type</th>
                <th className="px-3 py-2 text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-oj-forest/10">
              {backups.map((b) => (
                <tr key={b.id}>
                  <td className="px-3 py-2.5 font-600 text-oj-forest">{b.filename}</td>
                  <td className="px-3 py-2.5 text-oj-ink/80">{b.createdAt}</td>
                  <td className="px-3 py-2.5 text-oj-ink/80">{b.size}</td>
                  <td className="px-3 py-2.5">
                    <StatusChip value={b.type === "Automatic" ? "active" : "draft"} label={b.type} />
                  </td>
                  <td className="px-3 py-2.5 text-right flex justify-end gap-2">
                    <AButton tone="ghost" onClick={() => toast(`Downloading ${b.filename}`)}>Download</AButton>
                    <AButton tone="secondary" onClick={() => toast(`Restore point selected for ${b.filename}`)}>Restore</AButton>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
