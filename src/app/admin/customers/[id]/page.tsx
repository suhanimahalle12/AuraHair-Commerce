"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AButton, StatusChip, TagInput, useAdminApi } from "@/components/admin/kit";
import { useToast } from "@/components/ui/ToastProvider";
import { formatPaise } from "@/lib/money";

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- admin document
type Doc = Record<string, any>;

export default function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const api = useAdminApi();
  const { toast } = useToast();
  const [data, setData] = useState<{ customer: Doc; orders: Doc[]; loyalty: Doc | null } | null>(null);
  const [segments, setSegments] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const res = await api<{ customer: Doc; orders: Doc[]; loyalty: Doc | null }>(`/api/admin/customers/${id}`);
    if (res) {
      setData(res);
      setSegments(res.customer.segments ?? []);
    }
  }, [api, id]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!data) return <p className="font-body text-sm text-oj-ink/75" aria-busy="true">Loading…</p>;

  const { customer, orders, loyalty } = data;
  const ltv = orders
    .filter((o) => ["paid", "processing", "shipped", "delivered"].includes(o.status))
    .reduce((sum, o) => sum + (o.amounts?.totalPaise ?? 0), 0);

  return (
    <div className="flex flex-col gap-8">
      <div>
        <Link href="/admin/customers" className="font-body text-[11px] font-600 uppercase tracking-[0.16em] text-oj-ink/75 hover:text-oj-gold">
          ← Customers
        </Link>
        <h1 className="mt-1 font-display text-3xl font-500 text-oj-forest">{customer.name}</h1>
        <p className="font-body text-sm text-oj-ink/70">
          {customer.email}
          {customer.phone ? ` · ${customer.phone}` : ""} · joined{" "}
          {new Date(customer.createdAt).toLocaleDateString("en-IN", { dateStyle: "long" })}
        </p>
      </div>

      <div className="grid gap-px overflow-hidden border border-oj-forest/15 bg-oj-forest/10 sm:grid-cols-3">
        {[
          { label: "Lifetime value", value: formatPaise(ltv) },
          { label: "Orders", value: String(orders.length) },
          { label: "Loyalty", value: loyalty ? `${loyalty.pointsBalance} pts · ${loyalty.tier}` : "—" },
        ].map((s) => (
          <div key={s.label} className="bg-oj-cream p-6 text-center">
            <p className="font-body text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">{s.label}</p>
            <p className="mt-1.5 font-display text-2xl text-oj-forest">{s.value}</p>
          </div>
        ))}
      </div>

      <section aria-label="Segments" className="border border-oj-forest/15 bg-white/40 p-6">
        <h2 className="mb-3 font-display text-xl font-500 text-oj-forest">Segments</h2>
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-64 flex-1">
            <TagInput values={segments} onChange={setSegments} placeholder="vip, salon-partner… + Enter" />
          </div>
          <AButton
            disabled={saving}
            onClick={async () => {
              setSaving(true);
              const res = await api<{ customer: Doc }>(`/api/admin/customers/${id}`, {
                method: "PATCH",
                body: JSON.stringify({ segments }),
              });
              setSaving(false);
              if (res) toast("Segments saved.");
            }}
          >
            {saving ? "Saving…" : "Save segments"}
          </AButton>
        </div>
      </section>

      <section aria-label="Orders" className="border border-oj-forest/15 bg-white/40 p-6">
        <h2 className="mb-4 font-display text-xl font-500 text-oj-forest">Order history</h2>
        {orders.length === 0 ? (
          <p className="font-body text-sm text-oj-ink/75">No orders yet.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {orders.map((o) => (
              <li key={o.orderNumber} className="flex flex-wrap items-center justify-between gap-3 border-b border-oj-forest/10 pb-2 last:border-0">
                <Link href={`/admin/orders/${o.orderNumber}`} className="font-body text-sm font-600 text-oj-forest hover:text-oj-gold">
                  {o.orderNumber}
                </Link>
                <span className="font-body text-xs text-oj-ink/75">
                  {new Date(o.createdAt).toLocaleDateString("en-IN", { dateStyle: "medium" })}
                </span>
                <StatusChip value={o.status} />
                <span className="font-body text-sm">{formatPaise(o.amounts?.totalPaise ?? 0)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
