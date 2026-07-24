"use client";

import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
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
const FOREST = "#1F3B2E";

export default function AnalyticsAdminPage() {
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
    orders: d.orders,
  }));

  return (
    <div id="overview" className="flex flex-col gap-8">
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

      <section id="revenue" aria-label="Revenue trend" className="border border-oj-forest/15 bg-white/40 p-6">
        <h2 className="mb-4 font-display text-xl font-500 text-oj-forest">Revenue trend (₹)</h2>
        <div style={{ width: "100%", height: 280 }}>
          <ResponsiveContainer>
            <LineChart data={chartData}>
              <CartesianGrid stroke="#1F3B2E15" vertical={false} />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#26241F99" }} tickLine={false} axisLine={{ stroke: "#1F3B2E25" }} />
              <YAxis tick={{ fontSize: 11, fill: "#26241F99" }} tickLine={false} axisLine={false} width={70} />
              <Tooltip
                formatter={(value, name) =>
                  name === "revenue"
                    ? [`₹${Number(value).toLocaleString("en-IN")}`, "Revenue"]
                    : [String(value), "Orders"]
                }
              />
              <Line type="monotone" dataKey="revenue" stroke={GOLD} strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section id="top-products" aria-label="Top products" className="border border-oj-forest/15 bg-white/40 p-6">
          <h2 className="mb-4 font-display text-xl font-500 text-oj-forest">Top products (all time)</h2>
          <div style={{ width: "100%", height: 260 }}>
            <ResponsiveContainer>
              <BarChart data={data.topProducts.map((p) => ({ name: p.name.split(" ").slice(0, 2).join(" "), revenue: p.revenuePaise / 100 }))} layout="vertical" margin={{ left: 40 }}>
                <XAxis type="number" tick={{ fontSize: 11, fill: "#26241F99" }} tickLine={false} axisLine={false} />
                <YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 11, fill: "#26241F" }} tickLine={false} axisLine={false} />
                <Tooltip formatter={(value) => [`₹${Number(value).toLocaleString("en-IN")}`, "Revenue"]} />
                <Bar dataKey="revenue" fill={FOREST} radius={[0, 2, 2, 0]} barSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section id="ratings" aria-label="Ratings" className="border border-oj-forest/15 bg-white/40 p-6">
          <h2 className="mb-4 font-display text-xl font-500 text-oj-forest">Ratings distribution</h2>
          <div style={{ width: "100%", height: 260 }}>
            <ResponsiveContainer>
              <BarChart data={[5, 4, 3, 2, 1].map((r) => ({ rating: `${r}★`, count: data.ratingDistribution.find((d) => d.rating === r)?.count ?? 0 }))}>
                <XAxis dataKey="rating" tick={{ fontSize: 12, fill: "#26241F" }} tickLine={false} axisLine={{ stroke: "#1F3B2E25" }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#26241F99" }} tickLine={false} axisLine={false} width={30} />
                <Tooltip />
                <Bar dataKey="count" fill={GOLD} radius={[2, 2, 0, 0]} barSize={38} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section id="coupons" aria-label="Coupon performance" className="border border-oj-forest/15 bg-white/40 p-6">
          <h2 className="mb-4 font-display text-xl font-500 text-oj-forest">Coupon performance</h2>
          {data.couponReport.length === 0 ? (
            <p className="font-body text-sm text-oj-ink/75">No coupon redemptions yet.</p>
          ) : (
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-oj-forest/15">
                  {["Code", "Orders", "Discount", "Revenue"].map((h) => (
                    <th key={h} className="px-2 py-2 font-body text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.couponReport.map((c) => (
                  <tr key={c.code} className="border-b border-oj-forest/10 last:border-0">
                    <td className="px-2 py-2 font-body text-sm font-600 text-oj-forest">{c.code}</td>
                    <td className="px-2 py-2 font-body text-sm">{c.uses}</td>
                    <td className="px-2 py-2 font-body text-sm text-oj-gold">− {formatPaise(c.discountPaise)}</td>
                    <td className="px-2 py-2 font-body text-sm">{formatPaise(c.revenuePaise)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section id="pipeline" aria-label="Order pipeline" className="border border-oj-forest/15 bg-white/40 p-6">
          <h2 className="mb-4 font-display text-xl font-500 text-oj-forest">Order pipeline (all time)</h2>
          <ul className="flex flex-col gap-2">
            {data.statusBreakdown.map((s) => (
              <li key={s.status} className="flex items-center justify-between border-b border-oj-forest/10 pb-2 font-body text-sm last:border-0">
                <span className="uppercase tracking-[0.1em] text-oj-ink/70">{s.status.replace("_", " ")}</span>
                <span className="font-600 text-oj-forest">{s.count}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
