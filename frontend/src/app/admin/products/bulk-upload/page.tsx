"use client";

import { useRef, useState } from "react";
import { AButton, useAdminApi } from "@/components/admin/kit";
import { useToast } from "@/components/ui/ToastProvider";

interface RowResult {
  row: number;
  sku: string;
  action: "created" | "updated" | "error";
  message: string;
}

interface BulkResponse {
  results: RowResult[];
  summary: { created: number; updated: number; errors: number; total: number };
}

const ACTION_TONE: Record<RowResult["action"], string> = {
  created: "text-oj-forest",
  updated: "text-[#B0894F]",
  error: "text-red-800",
};

/**
 * Products → Bulk Upload: CSV import against the existing
 * /api/admin/products/bulk endpoint (rows are upserted by SKU, safe to
 * re-run). Required columns: name, format, sku, variant_label, price_rupees,
 * stock — optional: status, short_description.
 */
export default function BulkUploadAdminPage() {
  const api = useAdminApi();
  const { toast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState("");
  const [csv, setCsv] = useState("");
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<BulkResponse | null>(null);

  function onPickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setResult(null);
    const reader = new FileReader();
    reader.onload = () => setCsv(String(reader.result ?? ""));
    reader.readAsText(file);
  }

  async function upload() {
    if (!csv.trim()) {
      toast("Choose a CSV file first.", "error");
      return;
    }
    setUploading(true);
    try {
      const data = await api<BulkResponse>("/api/admin/products/bulk", {
        method: "POST",
        body: JSON.stringify({ csv }),
      });
      if (data) {
        setResult(data);
        toast(`${data.summary.created} created, ${data.summary.updated} updated, ${data.summary.errors} error(s).`);
      }
    } catch (err: unknown) {
      toast((err as Error).message || "CSV processing failed. Please check your headers and file format.", "error");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-3xl font-500 text-oj-forest">Bulk upload</h1>
        <p className="mt-1 max-w-2xl font-body text-sm font-300 text-oj-ink/70">
          Import or update products from a CSV. Re-uploading the same file is safe — rows are matched
          and upserted by SKU. Required columns: <code>name, format, sku, variant_label, price_rupees, stock</code>.
          Optional: <code>status, short_description</code>.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3 border border-oj-forest/15 bg-white/60 p-5">
        <input ref={fileRef} type="file" accept=".csv,text/csv" onChange={onPickFile} className="hidden" />
        <AButton tone="ghost" onClick={() => fileRef.current?.click()}>
          Choose CSV
        </AButton>
        <span className="font-body text-sm text-oj-ink/70">{fileName || "No file selected"}</span>
        <AButton onClick={() => void upload()} disabled={!csv.trim() || uploading}>
          {uploading ? "Uploading…" : "Upload"}
        </AButton>
      </div>

      {result ? (
        <div className="flex flex-col gap-4">
          <div className="flex gap-6 font-body text-sm text-oj-ink/70">
            <span>
              Created: <strong className="text-oj-forest">{result.summary.created}</strong>
            </span>
            <span>
              Updated: <strong className="text-[#B0894F]">{result.summary.updated}</strong>
            </span>
            <span>
              Errors: <strong className="text-red-800">{result.summary.errors}</strong>
            </span>
          </div>
          <div className="overflow-x-auto border border-oj-forest/15 bg-white/60">
            <table className="w-full text-left font-body text-sm">
              <thead>
                <tr className="border-b border-oj-forest/15 text-[11px] uppercase tracking-[0.1em] text-oj-ink/60">
                  <th className="px-4 py-3 font-600">Row</th>
                  <th className="px-4 py-3 font-600">SKU</th>
                  <th className="px-4 py-3 font-600">Result</th>
                  <th className="px-4 py-3 font-600">Message</th>
                </tr>
              </thead>
              <tbody>
                {result.results.map((r) => (
                  <tr key={r.row} className="border-b border-oj-forest/10 last:border-0">
                    <td className="px-4 py-3 text-oj-ink/70">{r.row}</td>
                    <td className="px-4 py-3 text-oj-ink/70">{r.sku}</td>
                    <td className={`px-4 py-3 font-600 capitalize ${ACTION_TONE[r.action]}`}>{r.action}</td>
                    <td className="px-4 py-3 text-oj-ink/70">{r.message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </div>
  );
}
