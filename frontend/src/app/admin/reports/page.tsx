import Link from "next/link";
import { connectDb } from "@backend/lib/db";
import { OrderModel, UserModel } from "@backend/models";
import { formatPaise } from "@/lib/money";
import { StatusChip } from "@/components/admin/kit";
import { ReportCsvButton } from "@/components/admin/ReportCsvButton";

export const dynamic = "force-dynamic";

const SETTLED = ["paid", "processing", "shipped", "delivered"];
const RANGES = [30, 60, 90] as const;

/**
 * Overview → Reports: full tabular exports the Analytics dashboard doesn't
 * provide (Analytics truncates to top-8 products / recent trends). Every row
 * here is a live query — no client fetch layer, this is a server component
 * like the dashboard and Analytics pages.
 */
export default async function ReportsAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>;
}) {
  const params = await searchParams;
  const range = (RANGES as readonly number[]).includes(Number(params.range)) ? Number(params.range) : 30;
  const cutoff = new Date(Date.now() - range * 24 * 60 * 60 * 1000);

  await connectDb();
  const [orders, productPerf, topCustomers] = await Promise.all([
    OrderModel.find({ createdAt: { $gte: cutoff } })
      .sort({ createdAt: -1 })
      .limit(500)
      .select("orderNumber email status amounts.totalPaise createdAt")
      .lean(),
    OrderModel.aggregate<{ _id: string; units: number; revenue: number; orders: number }>([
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
    ]),
    UserModel.aggregate<{ _id: string; name: string; email: string; orders: number; ltv: number }>([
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
    ]),
  ]);

  const salesTotal = orders.reduce((t, o) => t + (SETTLED.includes(o.status) ? o.amounts.totalPaise : 0), 0);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-500 text-oj-forest">Reports</h1>
          <p className="mt-1 font-body text-sm font-300 text-oj-ink/70">
            Full exportable tables. For visual trends and truncated top lists, see Analytics.
          </p>
        </div>
        <div className="flex gap-2">
          {RANGES.map((r) => (
            <Link
              key={r}
              href={`/admin/reports?range=${r}`}
              className="border px-4 py-2.5 font-body text-[11px] font-600 uppercase tracking-[0.16em]"
              style={
                r === range
                  ? { borderColor: "#1F3B2E", background: "#1F3B2E", color: "#F6F1E7" }
                  : { borderColor: "#1F3B2E30", color: "#1F3B2E" }
              }
            >
              {r}d
            </Link>
          ))}
        </div>
      </div>

      <section className="border border-oj-forest/15 bg-white/40 p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-500 text-oj-forest">
              Sales report — last {range} days
            </h2>
            <p className="mt-1 font-body text-xs text-oj-ink/70">
              {orders.length} order{orders.length === 1 ? "" : "s"} · {formatPaise(salesTotal)} settled
            </p>
          </div>
          <ReportCsvButton
            filename={`ojas-sales-${range}d-${new Date().toISOString().slice(0, 10)}.csv`}
            headers={["order_number", "email", "status", "total_rupees", "placed_at"]}
            rows={orders.map((o) => [o.orderNumber, o.email, o.status, (o.amounts.totalPaise / 100).toFixed(2), new Date(o.createdAt).toISOString()])}
          />
        </div>
        <div className="max-h-[420px] overflow-auto">
          <table className="w-full min-w-[640px] text-left">
            <thead className="sticky top-0 bg-oj-cream">
              <tr className="border-b border-oj-forest/15">
                {["Order", "Customer", "Status", "Total", "Placed"].map((h) => (
                  <th key={h} className="px-3 py-2.5 font-body text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.orderNumber} className="border-b border-oj-forest/10 last:border-0">
                  <td className="px-3 py-2.5 font-body text-sm font-600 text-oj-forest">{o.orderNumber}</td>
                  <td className="px-3 py-2.5 font-body text-xs text-oj-ink/75">{o.email}</td>
                  <td className="px-3 py-2.5"><StatusChip value={o.status} /></td>
                  <td className="px-3 py-2.5 font-body text-sm">{formatPaise(o.amounts.totalPaise)}</td>
                  <td className="px-3 py-2.5 font-body text-xs text-oj-ink/70">
                    {new Date(o.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                  </td>
                </tr>
              ))}
              {orders.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-3 py-8 text-center font-body text-sm text-oj-ink/75">
                    No orders in this window.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>

      <section className="border border-oj-forest/15 bg-white/40 p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-500 text-oj-forest">Product performance — all time</h2>
          <ReportCsvButton
            filename={`ojas-products-${new Date().toISOString().slice(0, 10)}.csv`}
            headers={["product", "units_sold", "orders", "revenue_rupees"]}
            rows={productPerf.map((p) => [p._id, p.units, p.orders, (p.revenue / 100).toFixed(2)])}
          />
        </div>
        <div className="max-h-[420px] overflow-auto">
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

      <section id="customers" className="border border-oj-forest/15 bg-white/40 p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-500 text-oj-forest">Top customers by lifetime value</h2>
            <p className="mt-1 font-body text-xs text-oj-ink/70">
              For the full customer list, see <Link href="/admin/customers" className="underline hover:text-oj-gold">Customers</Link>{" "}
              (its own CSV export covers every customer, not just the top 20).
            </p>
          </div>
          <ReportCsvButton
            filename={`ojas-top-customers-${new Date().toISOString().slice(0, 10)}.csv`}
            headers={["name", "email", "orders", "ltv_rupees"]}
            rows={topCustomers.map((c) => [c.name, c.email, c.orders, (c.ltv / 100).toFixed(2)])}
          />
        </div>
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
