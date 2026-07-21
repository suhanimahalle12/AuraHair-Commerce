import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Types } from "mongoose";
import { requireUser } from "@/lib/auth/session";
import { connectDb } from "@backend/lib/db";
import { formatPaise } from "@/lib/money";
import { OrderModel } from "@backend/models";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Order Detail | OJAS",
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

interface PageProps {
  params: Promise<{ orderNumber: string }>;
}

export default async function AccountOrderDetailPage({ params }: PageProps) {
  const { orderNumber } = await params;
  const user = await requireUser(`/account/orders/${orderNumber}`);
  await connectDb();
  const order = await OrderModel.findOne({
    orderNumber,
    user: new Types.ObjectId(user.id),
  }).lean();
  if (!order) notFound();

  const a = order.amounts;

  return (
    <main className="min-h-screen bg-oj-cream px-6 py-16">
      <div className="mx-auto flex max-w-2xl flex-col gap-8">
        <header>
          <Link href="/account/orders" className="font-body text-[11px] font-600 uppercase tracking-[0.18em] text-oj-ink/75 underline-offset-4 hover:text-oj-gold hover:underline">
            ← All orders
          </Link>
          <div className="mt-3 flex flex-wrap items-baseline justify-between gap-3">
            <h1 className="font-display text-4xl font-500 text-oj-forest">{order.orderNumber}</h1>
            <span className="border border-oj-gold/50 px-3 py-1.5 font-body text-[11px] font-600 uppercase tracking-[0.18em] text-oj-gold">
              {STATUS_LABELS[order.status] ?? order.status}
            </span>
          </div>
          <p className="mt-2 font-body text-xs text-oj-ink/75">
            Placed {new Date(order.createdAt).toLocaleString("en-IN", { dateStyle: "long", timeStyle: "short" })}
            {" · "}
            {order.payment.provider === "cod" ? "Cash on delivery" : `Paid via ${order.payment.provider}`}
          </p>
        </header>

        <section aria-label="Items" className="border border-oj-forest/15 bg-white/40 p-8">
          <ul className="flex flex-col gap-3 border-b border-oj-forest/10 pb-5">
            {order.items.map((item) => (
              <li key={item.variantSku} className="flex justify-between gap-4 font-body text-sm text-oj-ink">
                <span className="text-oj-ink/80">
                  {item.productName} <span className="text-oj-ink/75">· {item.variantLabel} × {item.quantity}</span>
                </span>
                <span>{formatPaise(item.lineTotalPaise)}</span>
              </li>
            ))}
          </ul>
          <dl className="flex flex-col gap-2.5 py-5 font-body text-sm text-oj-ink/80">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatPaise(a.subtotalPaise)}</dd></div>
            {a.discountPaise > 0 ? (
              <div className="flex justify-between text-oj-gold"><dt>Discount</dt><dd>− {formatPaise(a.discountPaise)}</dd></div>
            ) : null}
            <div className="flex justify-between"><dt>Shipping</dt><dd>{a.shippingPaise === 0 ? "Complimentary" : formatPaise(a.shippingPaise)}</dd></div>
            <div className="flex justify-between text-oj-ink/75"><dt>Includes GST</dt><dd>{formatPaise(a.taxPaise)}</dd></div>
          </dl>
          <div className="flex justify-between border-t border-oj-forest/10 pt-4">
            <span className="font-body text-[11px] font-700 uppercase tracking-[0.22em] text-oj-forest">Total</span>
            <span className="font-display text-2xl text-oj-forest">{formatPaise(a.totalPaise)}</span>
          </div>
        </section>

        <section aria-label="Delivery" className="border border-oj-forest/15 bg-white/40 p-8">
          <h2 className="font-body text-[11px] font-700 uppercase tracking-[0.28em] text-oj-gold">
            Delivery
          </h2>
          <p className="mt-4 font-body text-sm font-300 leading-relaxed text-oj-ink/80">
            {order.shippingAddress.fullName}
            <br />
            {order.shippingAddress.line1}
            {order.shippingAddress.line2 ? <>, {order.shippingAddress.line2}</> : null}
            <br />
            {order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.postalCode}
            {order.shippingMethod?.name ? (
              <>
                <br />
                <span className="text-oj-ink/75">{order.shippingMethod.name} shipping</span>
              </>
            ) : null}
            {order.tracking?.number ? (
              <>
                <br />
                <span className="text-oj-ink/75">
                  Courier reference:{" "}
                  {order.tracking.url ? (
                    <a href={order.tracking.url} target="_blank" rel="noopener noreferrer" className="text-oj-gold underline underline-offset-4">
                      {order.tracking.number}
                    </a>
                  ) : (
                    order.tracking.number
                  )}
                </span>
              </>
            ) : null}
          </p>
        </section>

        <section aria-label="History" className="border border-oj-forest/15 bg-white/40 p-8">
          <h2 className="font-body text-[11px] font-700 uppercase tracking-[0.28em] text-oj-gold">
            The journey
          </h2>
          <ol className="mt-5 flex flex-col gap-4 border-l border-oj-forest/15 pl-5">
            {[...order.statusHistory].reverse().map((h, i) => (
              <li key={i} className="relative">
                <span aria-hidden="true" className="absolute -left-[26px] top-1.5 h-2.5 w-2.5 rounded-full border border-oj-gold bg-oj-cream" />
                <p className="font-body text-sm font-600 text-oj-forest">
                  {STATUS_LABELS[h.status] ?? h.status}
                </p>
                <p className="font-body text-xs text-oj-ink/75">
                  {new Date(h.at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                  {h.note ? ` — ${h.note}` : ""}
                </p>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </main>
  );
}
