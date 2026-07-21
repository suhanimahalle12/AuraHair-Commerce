import type { Metadata } from "next";
import Link from "next/link";
import { Types } from "mongoose";
import { requireUser } from "@/lib/auth/session";
import { connectDb } from "@backend/lib/db";
import { formatPaise } from "@/lib/money";
import { OrderModel } from "@backend/models";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Your Orders | OJAS",
  robots: { index: false, follow: false },
};

const STATUS_LABELS: Record<string, string> = {
  pending: "Awaiting payment",
  payment_failed: "Payment failed",
  paid: "Payment received",
  processing: "Being prepared",
  shipped: "On its way",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

export default async function AccountOrdersPage() {
  const user = await requireUser("/account/orders");
  await connectDb();
  const orders = await OrderModel.find({ user: new Types.ObjectId(user.id) })
    .sort({ createdAt: -1 })
    .lean();

  return (
    <main className="min-h-screen bg-oj-cream px-6 py-16">
      <div className="mx-auto flex max-w-2xl flex-col gap-10">
        <header>
          <p className="font-body text-[11px] font-600 uppercase tracking-[0.42em] text-oj-gold">
            Your account
          </p>
          <h1 className="mt-2 font-display text-4xl font-500 text-oj-forest">Order history</h1>
          <Link href="/account" className="mt-3 inline-block font-body text-[11px] font-600 uppercase tracking-[0.18em] text-oj-ink/75 underline-offset-4 hover:text-oj-gold hover:underline">
            ← Back to account
          </Link>
        </header>

        {orders.length === 0 ? (
          <div className="flex flex-col items-start gap-4 border border-oj-forest/15 bg-white/40 p-8">
            <p className="font-body text-sm font-300 text-oj-ink/70">
              No orders yet — your first ritual awaits.
            </p>
            <Link
              href="/shop"
              className="border border-oj-forest bg-oj-forest px-6 py-3 font-body text-[11px] font-600 uppercase tracking-[0.22em] text-oj-sand transition-colors duration-500 hover:bg-oj-forest-deep"
            >
              Explore the shop
            </Link>
          </div>
        ) : (
          <ul className="flex flex-col gap-4">
            {orders.map((order) => (
              <li key={order.orderNumber}>
                <Link
                  href={`/account/orders/${order.orderNumber}`}
                  className="group flex flex-wrap items-center justify-between gap-4 border border-oj-forest/15 bg-white/40 p-6 transition-colors hover:border-oj-gold/50"
                >
                  <div>
                    <p className="font-body text-sm font-700 text-oj-forest transition-colors group-hover:text-oj-gold">
                      {order.orderNumber}
                    </p>
                    <p className="mt-1 font-body text-xs text-oj-ink/75">
                      {new Date(order.createdAt).toLocaleDateString("en-IN", { dateStyle: "long" })}
                      {" · "}
                      {order.items.reduce((n, i) => n + i.quantity, 0)} items
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="border border-oj-gold/40 px-2.5 py-1 font-body text-[10px] font-600 uppercase tracking-[0.14em] text-oj-gold">
                      {STATUS_LABELS[order.status] ?? order.status}
                    </span>
                    <span className="font-body text-sm text-oj-ink">
                      {formatPaise(order.amounts.totalPaise)}
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
