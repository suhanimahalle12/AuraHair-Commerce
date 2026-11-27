import type { Metadata } from "next";
import Link from "next/link";
import { Types } from "mongoose";
import { requireUser } from "@/lib/auth/session";
import { connectDb } from "@backend/lib/db";
import { formatPaise } from "@/lib/money";
import { OrderModel, ProductModel, ReturnRequestModel } from "@backend/models";
import { OrderActionButtons } from "@/components/account/OrderActionButtons";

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
  const [orders, returnRequests] = await Promise.all([
    OrderModel.find({ user: new Types.ObjectId(user.id) }).sort({ createdAt: -1 }).lean(),
    ReturnRequestModel.find({ userId: new Types.ObjectId(user.id) }).select("orderNumber").lean(),
  ]);

  const returnedOrderNumbers = new Set(returnRequests.map((r) => r.orderNumber));

  // Order lines store the product id; "Buy again" needs the product slug.
  const productIds = [...new Set(orders.flatMap((o) => o.items.map((i) => String(i.product))))];
  const products = productIds.length
    ? await ProductModel.find({ _id: { $in: productIds } }).select("slug").lean()
    : [];
  const slugById = new Map(products.map((p) => [String(p._id), p.slug]));

  return (
    <main className="min-h-screen bg-oj-cream px-5 py-16 sm:px-8 lg:py-24">
      <div className="mx-auto flex max-w-3xl flex-col gap-10">
        <header>
          <p className="font-body text-[10.5px] font-600 uppercase tracking-[0.42em] text-oj-gold-text">
            Your account
          </p>
          <h1 className="mt-3 font-display text-[clamp(34px,4.5vw,52px)] font-400 leading-[1.05] text-oj-forest">Order history</h1>
          <Link href="/account" className="mt-3 inline-block font-body text-[11px] font-600 uppercase tracking-[0.18em] text-oj-muted oj-link transition-colors hover:text-oj-gold-text">
            ← Back to account
          </Link>
        </header>

        {orders.length === 0 ? (
          <div className="flex flex-col items-start gap-4 rounded-[2px] border border-oj-taupe/40 bg-white p-8">
            <p className="font-body text-sm font-300 text-oj-muted">
              No orders yet — your first ritual awaits.
            </p>
            <Link
              href="/shop"
              className="oj-wipe rounded-[2px] border border-oj-forest bg-oj-forest font-body text-[11px] font-600 uppercase tracking-[0.26em] text-oj-cream px-7 py-3.5"
            >
              Explore the shop
            </Link>
          </div>
        ) : (
          <ul className="flex flex-col gap-4">
            {orders.map((order) => {
              const hasReturn = returnedOrderNumbers.has(order.orderNumber);
              return (
                <li key={order.orderNumber} className="rounded-[2px] border border-oj-taupe/40 bg-white p-6 flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <Link
                        href={`/account/orders/${order.orderNumber}`}
                        className="font-body text-base font-700 text-oj-forest hover:text-oj-gold-text transition-colors"
                      >
                        {order.orderNumber}
                      </Link>
                      <p className="mt-1 font-body text-xs text-oj-muted">
                        Placed {new Date(order.createdAt).toLocaleDateString("en-IN", { dateStyle: "long" })}
                        {" · "}
                        {order.items.reduce((n, i) => n + i.quantity, 0)} items
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="rounded-full border border-oj-gold/40 px-3.5 py-1 font-body text-[10px] font-600 uppercase tracking-[0.14em] text-oj-gold-text">
                        {STATUS_LABELS[order.status] ?? order.status}
                      </span>
                      <span className="font-body text-base font-600 text-oj-forest">
                        {formatPaise(order.amounts.totalPaise)}
                      </span>
                    </div>
                  </div>

                  <OrderActionButtons
                    orderNumber={order.orderNumber}
                    status={order.status}
                    email={order.email}
                    hasReturnRequest={hasReturn}
                    items={order.items.map((i) => ({
                      name: i.productName,
                      slug: slugById.get(String(i.product)) ?? null,
                      variantSku: i.variantSku,
                      quantity: i.quantity,
                      unitPricePaise: i.unitPricePaise,
                    }))}
                  />
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </main>
  );
}
