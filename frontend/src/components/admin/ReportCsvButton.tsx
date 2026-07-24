"use client";

/** Generic CSV-download button (Reports page) — same client-side pattern as ExportReportButton. */
export function ReportCsvButton({
  filename,
  headers,
  rows,
}: {
  filename: string;
  headers: string[];
  rows: (string | number)[][];
}) {
  function esc(v: string | number): string {
    const s = String(v);
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }

  function onExport() {
    const lines = [headers.map(esc).join(","), ...rows.map((r) => r.map(esc).join(","))];
    const blob = new Blob([lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <button
      type="button"
      onClick={onExport}
      className="border border-oj-forest/30 px-4 py-2.5 font-body text-[11px] font-600 uppercase tracking-[0.16em] text-oj-forest transition-colors hover:border-oj-gold hover:text-oj-gold"
    >
      Export CSV
    </button>
  );
}
