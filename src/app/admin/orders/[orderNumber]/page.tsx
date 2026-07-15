"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AButton, AField, AInput, StatusChip, useAdminApi } from "@/components/admin/kit";
import { useToast } from "@/components/ui/ToastProvider";
import { formatPaise } from "@/lib/money";

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- admin document
type Doc = Record<string, any>;

const ACTIONS: { action: string; label: string; from: string[]; danger?: boolean }[] = [
  { action: "mark_processing", label: "Mark processing", from: ["paid"] },
  { action: "mark_shipped", label: "Mark shipped + email", from: ["processing"] },
  { action: "mark_delivered", label: "Mark delivered + email", from: ["shipped"] },
  { action: "cancel", label: "Cancel order", from: ["pending", "payment_failed", "paid", "processing"], danger: true },
  { action: "refund", label: "Refund + email", from: ["paid", "processing", "shipped", "delivered"], danger: true },
];

export default function AdminOrderDetailPage() {
  const { orderNumber } = useParams<{ orderNumber: string }>();
  const api = useAdminApi();
  const { toast } = useToast();
  const [order, setOrder] = useState<Doc | null>(null);
  const [tracking, setTracking] = useState({ carrier: "", number: "", url: "" });
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const data = await api<{ order: Doc }>(`/api/admin/orders/${orderNumber}`);
    if (data) setOrder(data.order);
  }, [api, orderNumber]);

  useEffect(() => {
    void load();
  }, [load]);

  async function run(action: string) {
    if ((action === "cancel" || action === "refund") && !window.confirm(`Really ${action} ${orderNumber}? Stock is returned automatically.`)) {
      return;
    }
    setBusy(true);
    const body: Doc = { action };
    if (action === "mark_shipped" && (tracking.number || tracking.carrier)) body.tracking = tracking;
    const result = await api<{ order: Doc }>(`/api/admin/orders/${orderNumber}`, {
      method: "POST",
      body: JSON.stringify(body),
    });
    setBusy(false);
    if (result) {
      toast("Order updated.");
      setOrder(result.order);
    }
  }

  if (!order) {
    return <p className="font-body text-sm text-oj-ink/50" aria-busy="true">Loading order…</p>;
  }

  const a = order.amounts ?? {};
  const addr = order.shippingAddress ?? {};
  const available = ACTIONS.filter((act) => act.from.includes(order.status));

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link href="/admin/orders" className="font-body text-[11px] font-600 uppercase tracking-[0.16em] text-oj-ink/50 hover:text-oj-gold">
            ← Orders
          </Link>
          <div className="mt-1 flex items-center gap-4">
            <h1 className="font-display text-3xl font-500 text-oj-forest">{order.orderNumber}</h1>
            <StatusChip value={order.status} />
          </div>
          <p className="mt-1 font-body text-xs text-oj-ink/60">
            {new Date(order.createdAt).toLocaleString("en-IN", { dateStyle: "long", timeStyle: "short" })} ·{" "}
            {order.payment?.provider} ({order.payment?.status})
          </p>
        </div>
        <div className="flex gap-2">
          <a href={`/admin/orders/${order.orderNumber}/invoice`} target="_blank" rel="noopener noreferrer" className="border border-oj-forest/30 px-4 py-2.5 font-body text-[11px] font-600 uppercase tracking-[0.16em] text-oj-forest hover:border-oj-gold hover:text-oj-gold">
            Invoice
          </a>
          <a href={`/admin/orders/${order.orderNumber}/packing-slip`} target="_blank" rel="noopener noreferrer" className="border border-oj-forest/30 px-4 py-2.5 font-body text-[11px] font-600 uppercase tracking-[0.16em] text-oj-forest hover:border-oj-gold hover:text-oj-gold">
            Packing slip
          </a>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section aria-label="Items" className="border border-oj-forest/15 bg-white/40 p-6 lg:col-span-2">
          <h2 className="mb-4 font-display text-xl font-500 text-oj-forest">Items</h2>
          <ul className="flex flex-col gap-2 border-b border-oj-forest/10 pb-4">
            {order.items?.map((item: Doc) => (
              <li key={item.variantSku} className="flex justify-between font-body text-sm text-oj-ink">
                <span>
                  {item.productName} <span className="text-oj-ink/50">· {item.variantLabel} × {item.quantity}</span>
                </span>
                <span>{formatPaise(item.lineTotalPaise)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 flex flex-col gap-1.5 font-body text-sm text-oj-ink/80">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatPaise(a.subtotalPaise ?? 0)}</dd></div>
            {a.discountPaise > 0 ? (
              <div className="flex justify-between text-oj-gold">
                <dt>Discount {order.couponCode ? `(${order.couponCode})` : ""}</dt>
                <dd>− {formatPaise(a.discountPaise)}</dd>
              </div>
            ) : null}
            <div className="flex justify-between"><dt>Shipping</dt><dd>{a.shippingPaise === 0 ? "Free" : formatPaise(a.shippingPaise ?? 0)}</dd></div>
            <div className="flex justify-between text-oj-ink/50"><dt>Includes GST</dt><dd>{formatPaise(a.taxPaise ?? 0)}</dd></div>
            <div className="mt-2 flex justify-between border-t border-oj-forest/10 pt-2 font-600 text-oj-forest">
              <dt>Total</dt><dd>{formatPaise(a.totalPaise ?? 0)}</dd>
            </div>
          </dl>
        </section>

        <section aria-label="Customer" className="border border-oj-forest/15 bg-white/40 p-6">
          <h2 className="mb-4 font-display text-xl font-500 text-oj-forest">Customer</h2>
          <p className="font-body text-sm text-oj-ink">{order.email}</p>
          {order.phone ? <p className="font-body text-sm text-oj-ink/70">{order.phone}</p> : null}
          <p className="mt-4 font-body text-sm leading-relaxed text-oj-ink/80">
            {addr.fullName}
            <br />
            {addr.line1}
            {addr.line2 ? <>, {addr.line2}</> : null}
            <br />
            {addr.city}, {addr.state} {addr.postalCode}
          </p>
          {order.tracking?.number ? (
            <p className="mt-4 font-body text-xs text-oj-ink/60">
              Tracking: {order.tracking.carrier} {order.tracking.number}
            </p>
          ) : null}
        </section>
      </div>

      {available.length > 0 ? (
        <section aria-label="Actions" className="border border-oj-forest/15 bg-white/40 p-6">
          <h2 className="mb-4 font-display text-xl font-500 text-oj-forest">Fulfilment</h2>
          {order.status === "processing" ? (
            <div className="mb-4 grid gap-3 sm:grid-cols-3">
              <AField label="Courier">
                <AInput value={tracking.carrier} onChange={(e) => setTracking({ ...tracking, carrier: e.target.value })} placeholder="Bluedart" />
              </AField>
              <AField label="Tracking number">
                <AInput value={tracking.number} onChange={(e) => setTracking({ ...tracking, number: e.target.value })} />
              </AField>
              <AField label="Tracking URL">
                <AInput value={tracking.url} onChange={(e) => setTracking({ ...tracking, url: e.target.value })} />
              </AField>
            </div>
          ) : null}
          <div className="flex flex-wrap gap-3">
            {available.map((act) => (
              <AButton key={act.action} tone={act.danger ? "danger" : "primary"} disabled={busy} onClick={() => void run(act.action)}>
                {act.label}
              </AButton>
            ))}
          </div>
        </section>
      ) : null}

      <section aria-label="History" className="border border-oj-forest/15 bg-white/40 p-6">
        <h2 className="mb-4 font-display text-xl font-500 text-oj-forest">History</h2>
        <ol className="flex flex-col gap-3 border-l border-oj-forest/15 pl-5">
          {[...(order.statusHistory ?? [])].reverse().map((h: Doc, i: number) => (
            <li key={i} className="relative">
              <span aria-hidden="true" className="absolute -left-[26px] top-1.5 h-2.5 w-2.5 rounded-full border border-oj-gold bg-oj-cream" />
              <p className="font-body text-sm font-600 text-oj-forest">{String(h.status).replace("_", " ")}</p>
              <p className="font-body text-xs text-oj-ink/55">
                {new Date(h.at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                {h.note ? ` — ${h.note}` : ""}
              </p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
