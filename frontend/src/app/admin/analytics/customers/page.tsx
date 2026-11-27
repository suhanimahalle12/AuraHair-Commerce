import { connectDb } from "@backend/lib/db";
import { UserModel } from "@backend/models";
import { getAnalytics } from "@/lib/admin/analytics";
import { formatPaise } from "@/lib/money";
import { DayTrendChart } from "@/components/admin/analytics/Charts";
import { RangeTabs, parseDays } from "@/components/admin/analytics/RangeTabs";

export const dynamic = "force-dynamic";

const SETTLED = ["paid", "processing", "shipped", "delivered"];

/** Analytics → Customers: acquisition trend + top customers by lifetime value. */
export default async function CustomersAnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ days?: string }>;
}) {
  const days = parseDays((await searchParams).days);
  const data = await getAnalytics(days);

  await connectDb();
  const topCustomers = await UserModel.aggregate<{ _id: string; name: string; email: string; orders: number; ltv: number }>([
    { $match: { role: "client" } },
    {
      $lookup: {
        from: "orders",
        let: { uid: "$_id" },
        pipeline: [
          { $match: { $expr: { $and: [{ $eq: ["$user", "$$uid"] }, { $in: ["$status", SETTLED] }] } } },
          { $group: { _id: null, orders: { $sum: 1 }, ltv: { $sum: "$amounts.totalPaise" } } },
        ],
        as: "stats",
      },
    },
    { $addFields: { orders: { $ifNull: [{ $arrayElemAt: ["$stats.orders", 0] }, 0] }, ltv: { $ifNull: [{ $arrayElemAt: ["$stats.ltv", 0] }, 0] } } },
    { $match: { ltv: { $gt: 0 } } },
    { $sort: { ltv: -1 } },
    { $limit: 20 },
    { $project: { name: 1, email: 1, orders: 1, ltv: 1 } },
  ]);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-500 text-oj-forest">Customers</h1>
          <p className="mt-1 font-body text-sm font-300 text-oj-ink/70">
            Acquisition and lifetime value — live from the database.
          </p>
        </div>
        <RangeTabs basePath="/admin/analytics/customers" days={days} />
      </div>

      <div className="grid gap-px overflow-hidden border border-oj-forest/15 bg-oj-forest/10 sm:grid-cols-2">
        {[
          { label: "Customers (all time)", value: String(data.totals.customersTotal) },
          { label: `New customers (${days}d)`, value: `+${data.totals.newCustomers}` },
        ].map((s) => (
          <div key={s.label} className="bg-oj-cream p-6 text-center">
            <p className="font-body text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">{s.label}</p>
            <p className="mt-1.5 font-display text-2xl text-oj-forest">{s.value}</p>
          </div>
        ))}
      </div>

      <section className="border border-oj-forest/15 bg-white/40 p-6">
        <h2 className="mb-4 font-display text-xl font-500 text-oj-forest">New customers per day</h2>
        <DayTrendChart data={data.traffic.newCustomersByDay.map((d) => ({ date: d.date, value: d.count }))} valueLabel="New customers" color="#1F3B2E" />
      </section>

      <section id="customers" className="border border-oj-forest/15 bg-white/40 p-6">
        <h2 className="mb-4 font-display text-xl font-500 text-oj-forest">Top customers by lifetime value</h2>
        <div className="max-h-[420px] overflow-auto">
          <table className="w-full min-w-[520px] text-left">
            <thead className="sticky top-0 bg-oj-cream">
              <tr className="border-b border-oj-forest/15">
                {["Customer", "Orders", "LTV"].map((h) => (
                  <th key={h} className="px-3 py-2.5 font-body text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {topCustomers.map((c) => (
                <tr key={c.email} className="border-b border-oj-forest/10 last:border-0">
                  <td className="px-3 py-2.5 font-body text-sm">
                    <span className="font-600 text-oj-forest">{c.name}</span>{" "}
                    <span className="text-oj-ink/60">· {c.email}</span>
                  </td>
                  <td className="px-3 py-2.5 font-body text-sm">{c.orders}</td>
                  <td className="px-3 py-2.5 font-body text-sm">{formatPaise(c.ltv)}</td>
                </tr>
              ))}
              {topCustomers.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-3 py-8 text-center font-body text-sm text-oj-ink/75">
                    No settled orders yet.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
