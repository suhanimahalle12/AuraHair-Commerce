import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Types } from "mongoose";
import { requireUser } from "@/lib/auth/session";
import { connectDb } from "@backend/lib/db";
import { formatPaise } from "@/lib/money";
import { OrderModel, ReturnRequestModel } from "@backend/models";
import { RequestReturnButton } from "@/components/account/RequestReturnButton";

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

const RETURN_STATUS_BADGES: Record<string, { label: string; color: string }> = {
  pending: { label: "Pending Review", color: "bg-amber-100 text-amber-800 border-amber-300" },
  approved: { label: "Return Approved", color: "bg-blue-100 text-blue-800 border-blue-300" },
  rejected: { label: "Return Rejected", color: "bg-red-100 text-red-800 border-red-300" },
  received: { label: "Item Received", color: "bg-purple-100 text-purple-800 border-purple-300" },
  completed: { label: "Refund Processed", color: "bg-emerald-100 text-emerald-800 border-emerald-300" },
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

  const returnReq = await ReturnRequestModel.findOne({ orderNumber }).lean();
  const a = order.amounts;

  return (
    <main className="min-h-screen bg-oj-cream px-5 py-16 sm:px-8 lg:py-24">
      <div className="mx-auto flex max-w-2xl flex-col gap-8">
        <header>
          <Link href="/account/orders" className="font-body text-[11px] font-600 uppercase tracking-[0.18em] text-oj-muted oj-link transition-colors hover:text-oj-gold-text">
            ← All orders
          </Link>
          <div className="mt-3 flex flex-wrap items-baseline justify-between gap-3">
            <h1 className="font-display text-[clamp(34px,4.5vw,52px)] font-400 leading-[1.05] text-oj-forest">{order.orderNumber}</h1>
            <div className="flex items-center gap-3">
              {order.status === "delivered" && !returnReq ? (
                <RequestReturnButton
                  orderNumber={order.orderNumber}
                  items={order.items.map((i) => ({
                    name: i.productName,
                    variantSku: i.variantSku,
                    quantity: i.quantity,
                    unitPricePaise: i.unitPricePaise,
                  }))}
                />
              ) : null}
              <span className="rounded-full border border-oj-gold/50 px-3.5 py-1.5 font-body text-[11px] font-600 uppercase tracking-[0.18em] text-oj-gold-text">
                {STATUS_LABELS[order.status] ?? order.status}
              </span>
            </div>
          </div>
          <p className="mt-2 font-body text-xs text-oj-muted">
            Placed {new Date(order.createdAt).toLocaleString("en-IN", { dateStyle: "long", timeStyle: "short" })}
            {" · "}
            {order.payment.provider === "cod" ? "Cash on delivery" : `Paid via ${order.payment.provider}`}
          </p>
        </header>

        {/* Return & Refund Status Card */}
        {returnReq ? (
          <section aria-label="Return Status" className="rounded-[2px] border border-oj-taupe/40 bg-white p-6 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-oj-taupe/40 pb-3">
              <div>
                <span className="font-mono text-xs font-700 text-oj-gold-text uppercase tracking-wider">
                  Return Request · {returnReq.rmaId}
                </span>
                <h2 className="font-display text-[22px] font-400 text-oj-forest mt-0.5">Return &amp; Refund Status</h2>
              </div>
              <span className={`border px-3 py-1 font-body text-[11px] font-600 uppercase tracking-[0.14em] rounded-full ${RETURN_STATUS_BADGES[returnReq.status]?.color || "bg-gray-100 text-gray-800"}`}>
                {RETURN_STATUS_BADGES[returnReq.status]?.label || returnReq.status}
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 font-body text-xs text-oj-ink">
              <div>
                <p className="font-600 text-oj-forest">Return Reason:</p>
                <p>{returnReq.reason}</p>
              </div>
              <div>
                <p className="font-600 text-oj-forest">Refund Amount:</p>
                <p className="font-mono font-600 text-oj-forest">{formatPaise(returnReq.refundAmountPaise)}</p>
              </div>
              {returnReq.customerNotes ? (
                <div className="sm:col-span-2">
                  <p className="font-600 text-oj-forest">Comments:</p>
                  <p className="italic">{returnReq.customerNotes}</p>
                </div>
              ) : null}
            </div>

            {returnReq.timeline && returnReq.timeline.length > 0 ? (
              <div className="border-t border-oj-taupe/40 pt-3">
                <p className="font-body text-xs font-600 text-oj-forest mb-2">RMA Progress:</p>
                <ul className="flex flex-col gap-1.5 font-body text-xs text-oj-muted">
                  {returnReq.timeline.map((step, idx) => (
                    <li key={idx} className="flex items-center gap-2">
                      <span className="text-oj-gold-text font-bold">✓</span>
                      <span className="font-600 text-oj-forest">{step.title}</span>
                      <span className="text-oj-muted font-mono">({step.date})</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </section>
        ) : null}

        <section aria-label="Items" className="rounded-[2px] border border-oj-taupe/40 bg-white p-8">
          <ul className="flex flex-col gap-3 border-b border-oj-taupe/40 pb-5">
            {order.items.map((item) => (
              <li key={item.variantSku} className="flex justify-between gap-4 font-body text-sm text-oj-ink">
                <span className="text-oj-ink">
                  {item.productName} <span className="text-oj-muted">· {item.variantLabel} × {item.quantity}</span>
                </span>
                <span>{formatPaise(item.lineTotalPaise)}</span>
              </li>
            ))}
          </ul>
          <dl className="flex flex-col gap-2.5 py-5 font-body text-sm text-oj-ink">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatPaise(a.subtotalPaise)}</dd></div>
            {a.discountPaise > 0 ? (
              <div className="flex justify-between text-oj-gold-text"><dt>Discount</dt><dd>− {formatPaise(a.discountPaise)}</dd></div>
            ) : null}
            <div className="flex justify-between"><dt>Shipping</dt><dd>{a.shippingPaise === 0 ? "Complimentary" : formatPaise(a.shippingPaise)}</dd></div>
            <div className="flex justify-between text-oj-muted"><dt>Includes GST</dt><dd>{formatPaise(a.taxPaise)}</dd></div>
          </dl>
          <div className="flex items-baseline justify-between border-t border-oj-taupe/40 pt-6">
            <span className="font-body text-[10.5px] font-600 uppercase tracking-[0.28em] text-oj-forest">Total</span>
            <span className="font-display text-[30px] leading-none text-oj-forest">{formatPaise(a.totalPaise)}</span>
          </div>
        </section>

        <section aria-label="Delivery" className="rounded-[2px] border border-oj-taupe/40 bg-white p-8">
          <h2 className="font-body text-[11px] font-700 uppercase tracking-[0.28em] text-oj-gold-text">
            Delivery
          </h2>
          <p className="mt-4 font-body text-sm font-300 leading-relaxed text-oj-ink">
            {order.shippingAddress.fullName}
            <br />
            {order.shippingAddress.line1}
            {order.shippingAddress.line2 ? <>, {order.shippingAddress.line2}</> : null}
            <br />
            {order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.postalCode}
            {order.shippingMethod?.name ? (
              <>
                <br />
                <span className="text-oj-muted">{order.shippingMethod.name} shipping</span>
              </>
            ) : null}
            {order.tracking?.number ? (
              <>
                <br />
                <span className="text-oj-muted">
                  Courier reference:{" "}
                  {order.tracking.url ? (
                    <a href={order.tracking.url} target="_blank" rel="noopener noreferrer" className="text-oj-gold-text underline underline-offset-4">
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

        <section aria-label="History" className="rounded-[2px] border border-oj-taupe/40 bg-white p-8">
          <h2 className="font-body text-[11px] font-700 uppercase tracking-[0.28em] text-oj-gold-text">
            The journey
          </h2>
          <ol className="mt-5 flex flex-col gap-4 border-l border-oj-taupe/40 pl-5">
            {[...order.statusHistory].reverse().map((h, i) => (
              <li key={i} className="relative">
                <span aria-hidden="true" className="absolute -left-[26px] top-1.5 h-2.5 w-2.5 rounded-full border border-oj-gold bg-oj-cream" />
                <p className="font-body text-sm font-600 text-oj-forest">
                  {STATUS_LABELS[h.status] ?? h.status}
                </p>
                <p className="font-body text-xs text-oj-muted">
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
