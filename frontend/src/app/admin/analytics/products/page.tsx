import { connectDb } from "@backend/lib/db";
import { OrderModel } from "@backend/models";
import { getAnalytics } from "@/lib/admin/analytics";
import { formatPaise } from "@/lib/money";
import { RankBarChart, ColumnBarChart } from "@/components/admin/analytics/Charts";

export const dynamic = "force-dynamic";

const SETTLED = ["paid", "processing", "shipped", "delivered"];

/** Analytics → Products: top sellers, full product performance and the
 *  review-rating distribution — all-time, aggregated live from Orders/Reviews. */
export default async function ProductsAnalyticsPage() {
  const data = await getAnalytics(30);

  await connectDb();
  const productPerf = await OrderModel.aggregate<{ _id: string; units: number; revenue: number; orders: number }>([
    { $match: { status: { $in: SETTLED } } },
    { $unwind: "$items" },
    {
      $group: {
        _id: "$items.productName",
        units: { $sum: "$items.quantity" },
        revenue: { $sum: "$items.lineTotalPaise" },
        orders: { $sum: 1 },
      },
    },
    { $sort: { revenue: -1 } },
  ]);

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="font-display text-3xl font-500 text-oj-forest">Products</h1>
        <p className="mt-1 font-body text-sm font-300 text-oj-ink/70">
          Product performance and ratings, all time — live from settled orders and approved reviews.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="border border-oj-forest/15 bg-white/40 p-6">
          <h2 className="mb-4 font-display text-xl font-500 text-oj-forest">Top products by revenue</h2>
          <RankBarChart
            data={data.topProducts.map((p) => ({ name: p.name.split(" ").slice(0, 2).join(" "), value: p.revenuePaise / 100 }))}
            format="currency"
          />
        </section>

        <section className="border border-oj-forest/15 bg-white/40 p-6">
          <h2 className="mb-4 font-display text-xl font-500 text-oj-forest">Ratings distribution</h2>
          <ColumnBarChart
            data={[5, 4, 3, 2, 1].map((r) => ({
              label: `${r}★`,
              value: data.ratingDistribution.find((d) => d.rating === r)?.count ?? 0,
            }))}
          />
        </section>
      </div>

      <section className="border border-oj-forest/15 bg-white/40 p-6">
        <h2 className="mb-4 font-display text-xl font-500 text-oj-forest">Product performance — all time</h2>
        <div className="max-h-[480px] overflow-auto">
          <table className="w-full min-w-[560px] text-left">
            <thead className="sticky top-0 bg-oj-cream">
              <tr className="border-b border-oj-forest/15">
                {["Product", "Units sold", "Orders", "Revenue"].map((h) => (
                  <th key={h} className="px-3 py-2.5 font-body text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {productPerf.map((p) => (
                <tr key={p._id} className="border-b border-oj-forest/10 last:border-0">
                  <td className="px-3 py-2.5 font-body text-sm font-600 text-oj-forest">{p._id}</td>
                  <td className="px-3 py-2.5 font-body text-sm">{p.units}</td>
                  <td className="px-3 py-2.5 font-body text-sm">{p.orders}</td>
                  <td className="px-3 py-2.5 font-body text-sm">{formatPaise(p.revenue)}</td>
                </tr>
              ))}
              {productPerf.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-3 py-8 text-center font-body text-sm text-oj-ink/75">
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
