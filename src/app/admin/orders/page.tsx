import { connectDb } from "@/lib/db";
import { formatPaise } from "@/lib/money";
import { OrderModel } from "@/models";

export const dynamic = "force-dynamic";

const STATUS_STYLES: Record<string, string> = {
  pending: "text-oj-ink/60 border-oj-ink/20",
  payment_failed: "text-red-900 border-red-900/30",
  paid: "text-oj-forest border-oj-forest/40",
  processing: "text-oj-gold border-oj-gold/40",
  shipped: "text-oj-forest border-oj-forest/40",
  delivered: "text-oj-forest border-oj-forest/40",
  cancelled: "text-oj-ink/40 border-oj-ink/15",
  refunded: "text-oj-ink/60 border-oj-ink/20",
};

/**
 * Phase 3 admin orders list (newest first). Filters, search, order detail,
 * fulfilment actions and invoices arrive with the full module in Phase 5.
 */
export default async function AdminOrdersPage() {
  await connectDb();
  const orders = await OrderModel.find({}).sort({ createdAt: -1 }).limit(50).lean();

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="font-display text-3xl font-500 text-oj-forest">Orders</h1>
        <p className="mt-1 font-body text-sm font-300 text-oj-ink/70">
          The {orders.length} most recent orders.
        </p>
      </div>

      <div className="overflow-x-auto border border-oj-forest/15 bg-white/40">
        <table className="w-full min-w-[720px] text-left">
          <thead>
            <tr className="border-b border-oj-forest/15">
              {["Order", "Placed", "Customer", "Items", "Total", "Payment", "Status"].map((h) => (
                <th
                  key={h}
                  scope="col"
                  className="px-4 py-3 font-body text-[10px] font-700 uppercase tracking-[0.22em] text-oj-forest/60"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.orderNumber} className="border-b border-oj-forest/10 last:border-0">
                <td className="px-4 py-3 font-body text-sm font-600 text-oj-forest">
                  {order.orderNumber}
                </td>
                <td className="px-4 py-3 font-body text-xs text-oj-ink/70">
                  {new Date(order.createdAt).toLocaleString("en-IN", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </td>
                <td className="px-4 py-3 font-body text-xs text-oj-ink/80">{order.email}</td>
                <td className="px-4 py-3 font-body text-xs text-oj-ink/70">
                  {order.items.reduce((n, i) => n + i.quantity, 0)}
                </td>
                <td className="px-4 py-3 font-body text-sm text-oj-ink">
                  {formatPaise(order.amounts.totalPaise)}
                </td>
                <td className="px-4 py-3 font-body text-xs text-oj-ink/70">
                  {order.payment.provider} · {order.payment.status}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-block border px-2.5 py-1 font-body text-[10px] font-600 uppercase tracking-[0.14em] ${STATUS_STYLES[order.status] ?? STATUS_STYLES.pending}`}
                  >
                    {order.status.replace("_", " ")}
                  </span>
                </td>
              </tr>
            ))}
            {orders.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center font-body text-sm text-oj-ink/50">
                  No orders yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
