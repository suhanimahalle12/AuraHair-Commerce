import { getAnalytics } from "@/lib/admin/analytics";
import { RangeTabs, parseDays } from "@/components/admin/analytics/RangeTabs";

export const dynamic = "force-dynamic";

/**
 * Analytics → Conversion Funnel: a real order-lifecycle funnel built from
 * Order.statusHistory (there's no visitor/session tracker in this store, so
 * a browse→cart→checkout visitor funnel isn't available — see Traffic page).
 * Each stage counts orders placed in-range that ever reached that status.
 */
export default async function ConversionFunnelPage({
  searchParams,
}: {
  searchParams: Promise<{ days?: string }>;
}) {
  const days = parseDays((await searchParams).days);
  const data = await getAnalytics(days);
  const { funnel } = data;

  const stages = [
    { label: "Live carts with items (current)", count: funnel.cartsWithItems },
    { label: "Orders placed", count: funnel.ordersPlaced },
    { label: "Payment captured", count: funnel.ordersPaid },
    { label: "Processing", count: funnel.ordersProcessing },
    { label: "Shipped", count: funnel.ordersShipped },
    { label: "Delivered", count: funnel.ordersDelivered },
  ];
  const top = Math.max(1, ...stages.map((s) => s.count));

  const dropOffs = [
    { label: "Payment failed", count: funnel.ordersPaymentFailed },
    { label: "Cancelled", count: funnel.ordersCancelled },
    { label: "Refunded", count: funnel.ordersRefunded },
  ];

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-500 text-oj-forest">Conversion Funnel</h1>
          <p className="mt-1 font-body text-sm font-300 text-oj-ink/70">
            Order lifecycle, {days}d window — how far orders placed in this range progressed. The top bar
            (live carts) is a current snapshot, not a {days}-day figure.
          </p>
        </div>
        <RangeTabs basePath="/admin/analytics/funnel" days={days} />
      </div>

      <section className="border border-oj-forest/15 bg-white/40 p-6">
        <h2 className="mb-6 font-display text-xl font-500 text-oj-forest">Funnel</h2>
        <ul className="flex flex-col gap-4">
          {stages.map((s, i) => {
            const prev = i > 0 ? (stages[i - 1]?.count ?? null) : null;
            const pctOfPrev = prev && prev > 0 ? Math.round((s.count / prev) * 100) : null;
            return (
              <li key={s.label} className="flex items-center gap-4">
                <div className="w-56 shrink-0 font-body text-sm text-oj-ink/85">{s.label}</div>
                <div className="h-3 flex-1 overflow-hidden rounded-full bg-oj-forest/10">
                  <div
                    className="h-full bg-oj-gold"
                    style={{ width: `${(s.count / top) * 100}%` }}
                  />
                </div>
                <span className="w-14 shrink-0 text-right font-body text-sm font-600 text-oj-forest">{s.count}</span>
                <span className="w-16 shrink-0 text-right font-body text-xs text-oj-ink/60">
                  {pctOfPrev !== null ? `${pctOfPrev}%` : "—"}
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="border border-oj-forest/15 bg-white/40 p-6">
        <h2 className="mb-4 font-display text-xl font-500 text-oj-forest">Drop-off ({days}d)</h2>
        <ul className="flex flex-col gap-2">
          {dropOffs.map((d) => (
            <li key={d.label} className="flex items-center justify-between border-b border-oj-forest/10 pb-2 font-body text-sm last:border-0">
              <span className="text-oj-ink/70">{d.label}</span>
              <span className="font-600 text-oj-forest">{d.count}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
