import { getAnalytics } from "@/lib/admin/analytics";
import { formatPaise } from "@/lib/money";
import { StatusChip } from "@/components/admin/kit";
import { DayTrendChart } from "@/components/admin/analytics/Charts";
import { RangeTabs, parseDays } from "@/components/admin/analytics/RangeTabs";

export const dynamic = "force-dynamic";

/** Analytics → Sales: order volume trend + the all-time status pipeline. */
export default async function SalesAnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ days?: string }>;
}) {
  const days = parseDays((await searchParams).days);
  const data = await getAnalytics(days);
  const pipelineTotal = data.statusBreakdown.reduce((t, s) => t + s.count, 0);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-500 text-oj-forest">Sales</h1>
          <p className="mt-1 font-body text-sm font-300 text-oj-ink/70">
            Order volume and fulfilment pipeline — live from the database.
          </p>
        </div>
        <RangeTabs basePath="/admin/analytics/sales" days={days} />
      </div>

      <div className="grid gap-px overflow-hidden border border-oj-forest/15 bg-oj-forest/10 sm:grid-cols-3">
        {[
          { label: `Settled orders (${days}d)`, value: String(data.totals.orders) },
          { label: `Revenue (${days}d)`, value: formatPaise(data.totals.revenuePaise) },
          { label: "All-time orders", value: String(pipelineTotal) },
        ].map((s) => (
          <div key={s.label} className="bg-oj-cream p-6 text-center">
            <p className="font-body text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">{s.label}</p>
            <p className="mt-1.5 font-display text-2xl text-oj-forest">{s.value}</p>
          </div>
        ))}
      </div>

      <section className="border border-oj-forest/15 bg-white/40 p-6">
        <h2 className="mb-4 font-display text-xl font-500 text-oj-forest">Orders placed per day</h2>
        <DayTrendChart data={data.revenueByDay.map((d) => ({ date: d.date, value: d.orders }))} valueLabel="Orders" />
      </section>

      <section id="pipeline" className="border border-oj-forest/15 bg-white/40 p-6">
        <h2 className="mb-4 font-display text-xl font-500 text-oj-forest">Order pipeline (all time)</h2>
        <ul className="flex flex-col gap-3">
          {data.statusBreakdown.map((s) => (
            <li key={s.status} className="flex items-center gap-4">
              <div className="w-32 shrink-0">
                <StatusChip value={s.status} />
              </div>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-oj-forest/10">
                <div
                  className="h-full bg-oj-gold"
                  style={{ width: `${pipelineTotal > 0 ? (s.count / pipelineTotal) * 100 : 0}%` }}
                />
              </div>
              <span className="w-12 shrink-0 text-right font-body text-sm font-600 text-oj-forest">{s.count}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
