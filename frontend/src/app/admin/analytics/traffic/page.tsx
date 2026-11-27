import { getAnalytics } from "@/lib/admin/analytics";
import { DayTrendChart } from "@/components/admin/analytics/Charts";
import { RangeTabs, parseDays } from "@/components/admin/analytics/RangeTabs";

export const dynamic = "force-dynamic";

/**
 * Analytics → Traffic: this store has no page-view/session/third-party
 * analytics instrumentation (no PageView model, no GA/Plausible pixel — see
 * DECISIONS.md if that changes). Rather than fabricate visit counts, this
 * page reports the real, DB-backed signals closest to "traffic" available
 * today: live shopping-cart sessions and new-visitor conversions (signups +
 * newsletter joins) over time.
 */
export default async function TrafficAnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ days?: string }>;
}) {
  const days = parseDays((await searchParams).days);
  const data = await getAnalytics(days);
  const { liveCarts } = data.traffic;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-500 text-oj-forest">Traffic</h1>
          <p className="mt-1 font-body text-sm font-300 text-oj-ink/70">
            No page-view/session tracker is wired up yet, so this page reports the real signals the store
            already records — live shopping sessions and new-visitor conversions — instead of estimated numbers.
          </p>
        </div>
        <RangeTabs basePath="/admin/analytics/traffic" days={days} />
      </div>

      <div className="grid gap-px overflow-hidden border border-oj-forest/15 bg-oj-forest/10 sm:grid-cols-3">
        {[
          { label: "Live carts — guest", value: String(liveCarts.guest) },
          { label: "Live carts — signed in", value: String(liveCarts.registered) },
          { label: "Live carts with items", value: String(liveCarts.withItems) },
        ].map((s) => (
          <div key={s.label} className="bg-oj-cream p-6 text-center">
            <p className="font-body text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">{s.label}</p>
            <p className="mt-1.5 font-display text-2xl text-oj-forest">{s.value}</p>
          </div>
        ))}
      </div>

      <section className="border border-oj-forest/15 bg-white/40 p-6">
        <h2 className="mb-4 font-display text-xl font-500 text-oj-forest">New account signups per day</h2>
        <DayTrendChart data={data.traffic.newCustomersByDay.map((d) => ({ date: d.date, value: d.count }))} valueLabel="Signups" color="#1F3B2E" />
      </section>

      <section className="border border-oj-forest/15 bg-white/40 p-6">
        <h2 className="mb-4 font-display text-xl font-500 text-oj-forest">Newsletter signups per day</h2>
        <DayTrendChart data={data.traffic.newsletterByDay.map((d) => ({ date: d.date, value: d.count }))} valueLabel="Signups" />
      </section>
    </div>
  );
}
