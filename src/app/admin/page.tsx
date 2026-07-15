import Link from "next/link";
import { connectDb } from "@/lib/db";
import { formatPaise } from "@/lib/money";
import { getAnalytics } from "@/lib/admin/analytics";
import { OrderModel, ProductModel, ReviewModel } from "@/models";
import { DashboardTrend } from "@/components/admin/DashboardTrend";

export const dynamic = "force-dynamic";

const LOW_STOCK_THRESHOLD = 10;

/** Dashboard (CLAUDE.md §4): live snapshot, recent orders, low stock, trend. */
export default async function AdminDashboardPage() {
  await connectDb();
  const [analytics, recentOrders, products, pendingReviews] = await Promise.all([
    getAnalytics(30),
    OrderModel.find({}).sort({ createdAt: -1 }).limit(6).select("orderNumber email status amounts.totalPaise createdAt").lean(),
    ProductModel.find({ deletedAt: null }).select("name variants").lean(),
    ReviewModel.countDocuments({ status: "pending" }),
  ]);

  const lowStock = products.flatMap((p) =>
    p.variants
      .filter((v) => v.stockOnHand - v.stockReserved < LOW_STOCK_THRESHOLD)
      .map((v) => ({ name: p.name, sku: v.sku, sellable: v.stockOnHand - v.stockReserved })),
  );

  const stats = [
    { label: "Revenue (30d)", value: formatPaise(analytics.totals.revenuePaise) },
    { label: "Orders (30d)", value: String(analytics.totals.orders) },
    { label: "Average order", value: formatPaise(analytics.totals.aovPaise) },
    { label: "Customers", value: String(analytics.totals.customersTotal) },
    { label: "Reviews awaiting", value: String(pendingReviews) },
  ];

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="font-display text-3xl font-500 text-oj-forest">Dashboard</h1>
        <p className="mt-1 font-body text-sm font-300 text-oj-ink/70">A quiet overview of the atelier.</p>
      </div>

      <div className="grid gap-px overflow-hidden border border-oj-forest/15 bg-oj-forest/10 sm:grid-cols-2 lg:grid-cols-5">
        {stats.map((s) => (
          <div key={s.label} className="bg-oj-cream p-6 text-center">
            <p className="font-body text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/60">{s.label}</p>
            <p className="mt-1.5 font-display text-2xl text-oj-forest">{s.value}</p>
          </div>
        ))}
      </div>

      <section aria-label="Sales trend" className="border border-oj-forest/15 bg-white/40 p-6">
        <h2 className="mb-4 font-display text-xl font-500 text-oj-forest">Sales trend — 30 days</h2>
        <DashboardTrend
          data={analytics.revenueByDay.map((d) => ({ date: d.date.slice(5), revenue: d.revenuePaise / 100 }))}
        />
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-label="Recent orders" className="border border-oj-forest/15 bg-white/40 p-6">
          <h2 className="mb-4 font-display text-xl font-500 text-oj-forest">Recent orders</h2>
          {recentOrders.length === 0 ? (
            <p className="font-body text-sm text-oj-ink/60">No orders yet.</p>
          ) : (
            <ul className="flex flex-col gap-2.5">
              {recentOrders.map((o) => (
                <li key={o.orderNumber} className="flex flex-wrap items-center justify-between gap-2 border-b border-oj-forest/10 pb-2.5 last:border-0">
                  <Link href={`/admin/orders/${o.orderNumber}`} className="font-body text-sm font-600 text-oj-forest hover:text-oj-gold">
                    {o.orderNumber}
                  </Link>
                  <span className="font-body text-xs text-oj-ink/60">{o.email}</span>
                  <span className="font-body text-xs uppercase tracking-[0.1em] text-oj-gold">{o.status.replace("_", " ")}</span>
                  <span className="font-body text-sm">{formatPaise(o.amounts.totalPaise)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-label="Low stock" className="border border-oj-forest/15 bg-white/40 p-6">
          <h2 className="mb-4 font-display text-xl font-500 text-oj-forest">Low stock alerts</h2>
          {lowStock.length === 0 ? (
            <p className="font-body text-sm text-oj-ink/60">All variants healthy (≥ {LOW_STOCK_THRESHOLD} sellable).</p>
          ) : (
            <ul className="flex flex-col gap-2.5">
              {lowStock.map((row) => (
                <li key={row.sku} className="flex items-center justify-between border-b border-oj-forest/10 pb-2.5 font-body text-sm last:border-0">
                  <span className="text-oj-ink/85">
                    {row.name} <span className="text-oj-ink/50">({row.sku})</span>
                  </span>
                  <span className="font-700 text-red-900">{row.sellable} left</span>
                </li>
              ))}
            </ul>
          )}
          <Link href="/admin/inventory" className="mt-4 inline-block font-body text-[11px] font-600 uppercase tracking-[0.16em] text-oj-forest underline-offset-4 hover:text-oj-gold hover:underline">
            Open inventory →
          </Link>
        </section>
      </div>
    </div>
  );
}
