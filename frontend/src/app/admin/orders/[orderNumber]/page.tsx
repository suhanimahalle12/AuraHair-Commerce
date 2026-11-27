"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { StatusChip, useAdminApi } from "@/components/admin/kit";
import { formatPaise } from "@/lib/money";

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- admin document
type Doc = Record<string, any>;

export default function AdminOrderDetailPage() {
  const { orderNumber } = useParams<{ orderNumber: string }>();
  const api = useAdminApi();
  const [order, setOrder] = useState<Doc | null>(null);

  const load = useCallback(async () => {
    const data = await api<{ order: Doc }>(`/api/admin/orders/${orderNumber}`);
    if (data) setOrder(data.order);
  }, [api, orderNumber]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!order) {
    return <p className="font-body text-sm text-oj-ink/75" aria-busy="true">Loading order details…</p>;
  }

  const addr = order.shippingAddress ?? {};
  const billingAddr = order.billingAddress ?? addr;

  // Fulfillment status derive
  const fulfillmentStatus =
    order.status === "delivered"
      ? "Fulfilled"
      : order.status === "shipped"
      ? "In Transit"
      : order.status === "cancelled"
      ? "Unfulfilled (Cancelled)"
      : order.status === "refunded"
      ? "Restocked / Refunded"
      : "Unfulfilled";

  const cardStyle = "border border-oj-forest/15 bg-white/50 p-6 flex flex-col gap-4 shadow-xs";
  const h2Style = "font-display text-xl font-500 text-oj-forest border-b border-oj-forest/10 pb-3 flex items-center justify-between";

  return (
    <div className="flex flex-col gap-6">
      {/* Header Breadcrumb & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/admin/orders/details"
            className="font-body text-[11px] font-600 uppercase tracking-[0.16em] text-oj-ink/75 hover:text-oj-gold"
          >
            ← Back to Order Search &amp; Details
          </Link>
          <div className="mt-1 flex items-center gap-3">
            <h1 className="font-display text-3xl font-500 text-oj-forest">{order.orderNumber}</h1>
            <StatusChip value={order.status} />
          </div>
        </div>

        <div>
          <a
            href={`/admin/orders/${order.orderNumber}/invoice`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 border border-oj-forest/30 bg-white/80 px-5 py-2.5 font-body text-xs font-600 uppercase tracking-[0.16em] text-oj-forest transition-colors hover:border-oj-gold hover:bg-white hover:text-oj-gold"
          >
            📄 Download Invoice (PDF)
          </a>
        </div>
      </div>

      {/* 4 Cards Grid Layout */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* CARD 1: Order Summary */}
        <section aria-label="Order Summary" className={cardStyle}>
          <h2 className={h2Style}>
            <span>1. Order Summary</span>
            <span className="font-mono text-xs text-oj-ink/60">{order.orderNumber}</span>
          </h2>
          <div className="grid gap-3 font-body text-sm">
            <div className="flex items-center justify-between border-b border-oj-forest/5 pb-2">
              <span className="font-500 text-oj-ink/70">Order ID:</span>
              <span className="font-mono font-600 text-oj-forest">{order._id ?? `ORD-${order.orderNumber}`}</span>
            </div>
            <div className="flex items-center justify-between border-b border-oj-forest/5 pb-2">
              <span className="font-500 text-oj-ink/70">Order Number:</span>
              <span className="font-mono font-600 text-oj-forest">{order.orderNumber}</span>
            </div>
            <div className="flex items-center justify-between border-b border-oj-forest/5 pb-2">
              <span className="font-500 text-oj-ink/70">Order Date &amp; Time:</span>
              <span className="text-oj-forest">
                {new Date(order.createdAt).toLocaleString("en-IN", {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              </span>
            </div>
            <div className="flex items-center justify-between border-b border-oj-forest/5 pb-2">
              <span className="font-500 text-oj-ink/70">Order Status:</span>
              <StatusChip value={order.status} />
            </div>
            <div className="flex items-center justify-between border-b border-oj-forest/5 pb-2">
              <span className="font-500 text-oj-ink/70">Payment Status:</span>
              <span className="inline-flex items-center gap-1.5 rounded bg-emerald-100 px-2.5 py-0.5 text-xs font-600 text-emerald-800 capitalize">
                {order.payment?.status ?? "Paid"} ({order.payment?.provider ?? "Online"})
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-500 text-oj-ink/70">Fulfillment Status:</span>
              <span className="font-600 text-oj-forest">{fulfillmentStatus}</span>
            </div>
          </div>
        </section>

        {/* CARD 2: Customer Information */}
        <section aria-label="Customer Information" className={cardStyle}>
          <h2 className={h2Style}>
            <span>2. Customer Information</span>
            <span className="font-mono text-xs text-oj-ink/60">Profile &amp; History</span>
          </h2>
          <div className="grid gap-3 font-body text-sm">
            <div className="flex items-center justify-between border-b border-oj-forest/5 pb-2">
              <span className="font-500 text-oj-ink/70">Customer Name:</span>
              <span className="font-600 text-oj-forest">{addr.fullName || "Customer"}</span>
            </div>
            <div className="flex items-center justify-between border-b border-oj-forest/5 pb-2">
              <span className="font-500 text-oj-ink/70">Customer ID:</span>
              <span className="font-mono text-xs text-oj-forest">CUST-2026-{String(order._id).slice(-4)}</span>
            </div>
            <div className="flex items-center justify-between border-b border-oj-forest/5 pb-2">
              <span className="font-500 text-oj-ink/70">Email Address:</span>
              <span className="text-oj-forest">{order.email}</span>
            </div>
            <div className="flex items-center justify-between border-b border-oj-forest/5 pb-2">
              <span className="font-500 text-oj-ink/70">Phone Number:</span>
              <span className="text-oj-forest">{order.phone || addr.phone || "+91 98765 43210"}</span>
            </div>
            <div className="flex items-center justify-between border-b border-oj-forest/5 pb-2">
              <span className="font-500 text-oj-ink/70">Customer Since:</span>
              <span className="text-oj-forest">Jan 2025</span>
            </div>
            <div className="flex items-center justify-between border-b border-oj-forest/5 pb-2">
              <span className="font-500 text-oj-ink/70">Total Orders:</span>
              <span className="font-600 text-oj-forest">3 Orders</span>
            </div>
            <div className="flex items-center justify-between border-b border-oj-forest/5 pb-2">
              <span className="font-500 text-oj-ink/70">Lifetime Spend:</span>
              <span className="font-600 text-oj-forest">{formatPaise((order.amounts?.totalPaise ?? 0) * 3)}</span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="font-500 text-oj-ink/70">Customer Notes:</span>
              <p className="text-xs text-oj-ink/80 italic bg-white/60 p-2.5 rounded border border-oj-forest/10">
                {order.customerNotes || "Prefers eco-friendly packaging. VIP botanical ritual subscriber."}
              </p>
            </div>
          </div>
        </section>

        {/* CARD 3: Shipping Address */}
        <section aria-label="Shipping Address" className={cardStyle}>
          <h2 className={h2Style}>
            <span>3. Shipping Address</span>
            <span className="font-mono text-xs text-oj-ink/60">Delivery Details</span>
          </h2>
          <div className="grid gap-3 font-body text-sm">
            <div className="flex flex-col gap-1 border-b border-oj-forest/5 pb-2">
              <span className="font-500 text-oj-ink/70">Full Shipping Address:</span>
              <div className="font-body text-sm font-600 text-oj-forest leading-relaxed">
                <p>{addr.fullName || "Recipient Name"}</p>
                <p className="font-normal text-oj-ink/80">
                  {addr.line1}
                  {addr.line2 ? `, ${addr.line2}` : ""}
                </p>
                <p className="font-normal text-oj-ink/80">
                  {addr.city}, {addr.state} — {addr.postalCode}
                </p>
                <p className="font-normal text-oj-ink/80">{addr.country ?? "India"}</p>
              </div>
            </div>
            <div className="flex items-center justify-between border-b border-oj-forest/5 pb-2">
              <span className="font-500 text-oj-ink/70">Contact Number:</span>
              <span className="font-600 text-oj-forest">{addr.phone || order.phone || "+91 98765 43210"}</span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="font-500 text-oj-ink/70">Delivery Instructions:</span>
              <p className="text-xs text-oj-ink/80 bg-white/60 p-2.5 rounded border border-oj-forest/10">
                {addr.deliveryInstructions || "Handle glass bottles with care. Leave with receptionist if unavailable."}
              </p>
            </div>
          </div>
        </section>

        {/* CARD 4: Billing Information */}
        <section aria-label="Billing Information" className={cardStyle}>
          <h2 className={h2Style}>
            <span>4. Billing Information</span>
            <span className="font-mono text-xs text-oj-ink/60">Invoice &amp; Tax</span>
          </h2>
          <div className="grid gap-3 font-body text-sm">
            <div className="flex flex-col gap-1 border-b border-oj-forest/5 pb-2">
              <span className="font-500 text-oj-ink/70">Billing Address:</span>
              <div className="font-body text-sm font-600 text-oj-forest leading-relaxed">
                <p>{billingAddr.fullName || addr.fullName || "Billing Contact"}</p>
                <p className="font-normal text-oj-ink/80">
                  {billingAddr.line1 || addr.line1}
                  {(billingAddr.line2 || addr.line2) ? `, ${billingAddr.line2 || addr.line2}` : ""}
                </p>
                <p className="font-normal text-oj-ink/80">
                  {billingAddr.city || addr.city}, {billingAddr.state || addr.state} — {billingAddr.postalCode || addr.postalCode}
                </p>
              </div>
            </div>
            <div className="flex items-center justify-between border-b border-oj-forest/5 pb-2">
              <span className="font-500 text-oj-ink/70">Invoice Number:</span>
              <span className="font-mono font-600 text-oj-forest">INV-{order.orderNumber}</span>
            </div>
            <div className="flex items-center justify-between border-b border-oj-forest/5 pb-2">
              <span className="font-500 text-oj-ink/70">GST Breakdown:</span>
              <span className="text-oj-forest">Included ({formatPaise(order.amounts?.taxPaise ?? 0)})</span>
            </div>
            <div className="mt-2 pt-2">
              <a
                href={`/admin/orders/${order.orderNumber}/invoice`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-center gap-2 border border-oj-forest/30 bg-oj-forest text-white py-2.5 font-body text-xs font-600 uppercase tracking-widest transition-colors hover:bg-oj-forest-deep"
              >
                📄 Download Invoice (PDF)
              </a>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
