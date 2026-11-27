import { getAnalytics } from "@/lib/admin/analytics";
import { formatPaise } from "@/lib/money";
import { DayTrendChart } from "@/components/admin/analytics/Charts";
import { RangeTabs, parseDays } from "@/components/admin/analytics/RangeTabs";

export const dynamic = "force-dynamic";

/** Analytics → Revenue: revenue trend + day-by-day breakdown, split out of
 *  the combined Analytics dashboard so this sidebar item has its own page. */
export default async function RevenueAnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ days?: string }>;
}) {
  const days = parseDays((await searchParams).days);
  const data = await getAnalytics(days);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-500 text-oj-forest">Revenue</h1>
          <p className="mt-1 font-body text-sm font-300 text-oj-ink/70">
            Settled revenue (paid/processing/shipped/delivered orders) — live from the database.
          </p>
        </div>
        <RangeTabs basePath="/admin/analytics/revenue" days={days} />
      </div>

      <div className="grid gap-px overflow-hidden border border-oj-forest/15 bg-oj-forest/10 sm:grid-cols-3">
        {[
          { label: `Revenue (${days}d)`, value: formatPaise(data.totals.revenuePaise) },
          { label: `Settled orders (${days}d)`, value: String(data.totals.orders) },
          { label: "Average order value", value: formatPaise(data.totals.aovPaise) },
        ].map((s) => (
          <div key={s.label} className="bg-oj-cream p-6 text-center">
            <p className="font-body text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">{s.label}</p>
            <p className="mt-1.5 font-display text-2xl text-oj-forest">{s.value}</p>
          </div>
        ))}
      </div>

      <section className="border border-oj-forest/15 bg-white/40 p-6">
        <h2 className="mb-4 font-display text-xl font-500 text-oj-forest">Revenue trend (₹)</h2>
        <DayTrendChart
          data={data.revenueByDay.map((d) => ({ date: d.date, value: d.revenuePaise / 100 }))}
          valueLabel="Revenue"
          format="currency"
        />
      </section>

      <section className="border border-oj-forest/15 bg-white/40 p-6">
        <h2 className="mb-4 font-display text-xl font-500 text-oj-forest">Day-by-day breakdown</h2>
        <div className="max-h-[420px] overflow-auto">
          <table className="w-full min-w-[420px] text-left">
            <thead className="sticky top-0 bg-oj-cream">
              <tr className="border-b border-oj-forest/15">
                {["Date", "Orders", "Revenue"].map((h) => (
                  <th key={h} className="px-3 py-2.5 font-body text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[...data.revenueByDay].reverse().map((d) => (
                <tr key={d.date} className="border-b border-oj-forest/10 last:border-0">
                  <td className="px-3 py-2.5 font-body text-sm text-oj-ink/85">
                    {new Date(d.date).toLocaleDateString("en-IN", { dateStyle: "medium" })}
                  </td>
                  <td className="px-3 py-2.5 font-body text-sm">{d.orders}</td>
                  <td className="px-3 py-2.5 font-body text-sm font-600 text-oj-forest">{formatPaise(d.revenuePaise)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
