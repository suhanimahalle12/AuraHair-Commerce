"use client";

/**
 * "Export report" per the reference admin topline: downloads the dashboard's
 * live numbers (KPIs, weekly revenue, top products) as a CSV — client-side,
 * from the same data the page rendered, so no extra API surface.
 */

export interface DashboardReport {
  rangeDays: number;
  kpis: { label: string; value: string }[];
  weekly: { label: string; revenueRupees: number; orders: number }[];
  topProducts: { name: string; unitsSold: number; revenueRupees: number }[];
}

function esc(v: string): string {
  return `"${v.replace(/"/g, '""')}"`;
}

export function ExportReportButton({ report }: { report: DashboardReport }) {
  function onExport() {
    const lines: string[] = [
      `OJAS dashboard report,${new Date().toISOString().slice(0, 10)}`,
      "",
      `KPIs (last ${report.rangeDays} days)`,
      ...report.kpis.map((k) => `${esc(k.label)},${esc(k.value)}`),
      "",
      "Weekly revenue (last 12 weeks)",
      "week,revenue_rupees,orders",
      ...report.weekly.map((w) => `${w.label},${w.revenueRupees.toFixed(2)},${w.orders}`),
      "",
      "Top products (settled orders, all time)",
      "product,units_sold,revenue_rupees",
      ...report.topProducts.map((p) => `${esc(p.name)},${p.unitsSold},${p.revenueRupees.toFixed(2)}`),
    ];
    const blob = new Blob([lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ojas-dashboard-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <button
      type="button"
      onClick={onExport}
      className="cursor-pointer rounded-lg bg-[var(--a-accent)] px-4 py-[9px] font-body text-xs font-700 text-oj-forest-deep transition-opacity hover:opacity-90"
    >
      Export report
    </button>
  );
}
