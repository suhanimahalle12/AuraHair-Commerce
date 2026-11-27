"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ASelect, useAdminApi } from "@/components/admin/kit";
import { formatPaise } from "@/lib/money";
import type { AnalyticsSummary } from "@/lib/admin/analytics";

const GOLD = "#B0894F";

const SECTIONS: { href: string; label: string; hint: string }[] = [
  { href: "/admin/analytics/revenue", label: "Revenue", hint: "Trend + day-by-day breakdown" },
  { href: "/admin/analytics/traffic", label: "Traffic", hint: "Shopping sessions + new-visitor signals" },
  { href: "/admin/analytics/sales", label: "Sales", hint: "Order volume + fulfilment pipeline" },
  { href: "/admin/analytics/products", label: "Products", hint: "Top sellers + ratings" },
  { href: "/admin/analytics/customers", label: "Customers", hint: "Acquisition + lifetime value" },
  { href: "/admin/analytics/marketing", label: "Marketing", hint: "Coupon impact + list growth" },
  { href: "/admin/analytics/funnel", label: "Conversion Funnel", hint: "Order lifecycle drop-off" },
];

/**
 * Analytics → Overview: the landing snapshot only (headline KPIs + revenue
 * trend). Deeper reporting lives on its own page per sidebar item below.
 */
export default function AnalyticsOverviewPage() {
  const api = useAdminApi();
  const [days, setDays] = useState(30);
  const [data, setData] = useState<AnalyticsSummary | null>(null);

  useEffect(() => {
    void (async () => {
      const res = await api<AnalyticsSummary>(`/api/admin/analytics?days=${days}`);
      if (res) setData(res);
    })();
  }, [api, days]);

  if (!data) return <p className="font-body text-sm text-oj-ink/75" aria-busy="true">Aggregating…</p>;

  const chartData = data.revenueByDay.map((d) => ({
    date: d.date.slice(5),
    revenue: d.revenuePaise / 100,
  }));

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-500 text-oj-forest">Analytics</h1>
          <p className="mt-1 font-body text-sm font-300 text-oj-ink/70">
            Live aggregations — nothing here is mocked.
          </p>
        </div>
        <ASelect value={days} onChange={(e) => setDays(Number(e.target.value))} style={{ maxWidth: 160 }}>
          <option value={7}>Last 7 days</option>
          <option value={30}>Last 30 days</option>
          <option value={90}>Last 90 days</option>
          <option value={365}>Last 12 months</option>
        </ASelect>
      </div>

      <div className="grid gap-px overflow-hidden border border-oj-forest/15 bg-oj-forest/10 sm:grid-cols-2 lg:grid-cols-5">
        {[
          { label: `Revenue (${days}d)`, value: formatPaise(data.totals.revenuePaise) },
          { label: `Orders (${days}d)`, value: String(data.totals.orders) },
          { label: "Average order", value: formatPaise(data.totals.aovPaise) },
          { label: "Customers", value: String(data.totals.customersTotal) },
          { label: `New (${days}d)`, value: String(data.totals.newCustomers) },
        ].map((s) => (
          <div key={s.label} className="bg-oj-cream p-6 text-center">
            <p className="font-body text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">{s.label}</p>
            <p className="mt-1.5 font-display text-2xl text-oj-forest">{s.value}</p>
          </div>
        ))}
      </div>

      <section aria-label="Revenue trend" className="border border-oj-forest/15 bg-white/40 p-6">
        <h2 className="mb-4 font-display text-xl font-500 text-oj-forest">Revenue trend (₹)</h2>
        <div style={{ width: "100%", height: 280 }}>
          <ResponsiveContainer>
            <LineChart data={chartData}>
              <CartesianGrid stroke="#1F3B2E15" vertical={false} />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#26241F99" }} tickLine={false} axisLine={{ stroke: "#1F3B2E25" }} />
              <YAxis tick={{ fontSize: 11, fill: "#26241F99" }} tickLine={false} axisLine={false} width={70} />
              <Tooltip formatter={(value) => [`₹${Number(value).toLocaleString("en-IN")}`, "Revenue"]} />
              <Line type="monotone" dataKey="revenue" stroke={GOLD} strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section aria-label="Analytics sections">
        <h2 className="mb-4 font-display text-xl font-500 text-oj-forest">Explore further</h2>
        <div className="grid gap-px overflow-hidden border border-oj-forest/15 bg-oj-forest/10 sm:grid-cols-2 lg:grid-cols-3">
          {SECTIONS.map((s) => (
            <Link
              key={s.href}
              href={s.href}
              className="group bg-white/40 p-5 transition-colors hover:bg-oj-cream"
            >
              <p className="font-display text-lg text-oj-forest group-hover:text-oj-gold">{s.label}</p>
              <p className="mt-1 font-body text-xs text-oj-ink/70">{s.hint}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
