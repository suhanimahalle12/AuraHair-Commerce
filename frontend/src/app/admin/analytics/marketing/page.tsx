import Link from "next/link";
import { getAnalytics } from "@/lib/admin/analytics";
import { formatPaise } from "@/lib/money";
import { DayTrendChart } from "@/components/admin/analytics/Charts";
import { RangeTabs, parseDays } from "@/components/admin/analytics/RangeTabs";

export const dynamic = "force-dynamic";

/** Analytics → Marketing: coupon revenue impact + newsletter growth. For
 *  managing the underlying coupons/announcements, see Growth → Marketing. */
export default async function MarketingAnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ days?: string }>;
}) {
  const days = parseDays((await searchParams).days);
  const data = await getAnalytics(days);
  const newsletterTotal = data.traffic.newsletterByDay.reduce((t, d) => t + d.count, 0);
  const couponRevenue = data.couponReport.reduce((t, c) => t + c.revenuePaise, 0);
  const couponDiscount = data.couponReport.reduce((t, c) => t + c.discountPaise, 0);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-500 text-oj-forest">Marketing</h1>
          <p className="mt-1 font-body text-sm font-300 text-oj-ink/70">
            Coupon impact and list growth — live from the database. Manage coupons/announcements in{" "}
            <Link href="/admin/marketing" className="underline hover:text-oj-gold">Growth → Marketing</Link>.
          </p>
        </div>
        <RangeTabs basePath="/admin/analytics/marketing" days={days} />
      </div>

      <div className="grid gap-px overflow-hidden border border-oj-forest/15 bg-oj-forest/10 sm:grid-cols-3">
        {[
          { label: `Coupon revenue (${days}d)`, value: formatPaise(couponRevenue) },
          { label: `Discount given (${days}d)`, value: formatPaise(couponDiscount) },
          { label: `New subscribers (${days}d)`, value: `+${newsletterTotal}` },
        ].map((s) => (
          <div key={s.label} className="bg-oj-cream p-6 text-center">
            <p className="font-body text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">{s.label}</p>
            <p className="mt-1.5 font-display text-2xl text-oj-forest">{s.value}</p>
          </div>
        ))}
      </div>

      <section id="coupons" className="border border-oj-forest/15 bg-white/40 p-6">
        <h2 className="mb-4 font-display text-xl font-500 text-oj-forest">Coupon performance ({days}d)</h2>
        {data.couponReport.length === 0 ? (
          <p className="font-body text-sm text-oj-ink/75">No coupon redemptions in this window.</p>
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

      <section className="border border-oj-forest/15 bg-white/40 p-6">
        <h2 className="mb-4 font-display text-xl font-500 text-oj-forest">Newsletter signups per day</h2>
        <DayTrendChart data={data.traffic.newsletterByDay.map((d) => ({ date: d.date, value: d.count }))} valueLabel="Signups" />
      </section>
    </div>
  );
}
