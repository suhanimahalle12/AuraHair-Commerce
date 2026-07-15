"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AInput, ASelect, StatusChip, useAdminApi } from "@/components/admin/kit";
import { formatPaise } from "@/lib/money";

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- admin document listing
type Doc = Record<string, any>;

const STATUSES = ["pending", "payment_failed", "paid", "processing", "shipped", "delivered", "cancelled", "refunded"];

export default function OrdersAdminPage() {
  const api = useAdminApi();
  const [items, setItems] = useState<Doc[]>([]);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");

  const load = useCallback(async () => {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (status) params.set("status", status);
    const data = await api<{ items: Doc[] }>(`/api/admin/orders?${params}`);
    if (data) setItems(data.items);
  }, [api, query, status]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-3xl font-500 text-oj-forest">Orders</h1>
        <p className="mt-1 font-body text-sm font-300 text-oj-ink/70">
          Search by order number or email; click through for fulfilment.
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="max-w-xs flex-1">
          <AInput type="search" placeholder="OJ-2026-000123 or email…" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <ASelect value={status} onChange={(e) => setStatus(e.target.value)} style={{ maxWidth: 200 }}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{s.replace("_", " ")}</option>
          ))}
        </ASelect>
      </div>

      <div className="overflow-x-auto border border-oj-forest/15 bg-white/40">
        <table className="w-full min-w-[720px] text-left">
          <thead>
            <tr className="border-b border-oj-forest/15">
              {["Order", "Placed", "Customer", "Items", "Total", "Payment", "Status"].map((h) => (
                <th key={h} className="px-4 py-3 font-body text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {items.map((order) => (
              <tr key={order.orderNumber} className="border-b border-oj-forest/10 last:border-0">
                <td className="px-4 py-3">
                  <Link href={`/admin/orders/${order.orderNumber}`} className="font-body text-sm font-700 text-oj-forest underline-offset-4 hover:text-oj-gold hover:underline">
                    {order.orderNumber}
                  </Link>
                </td>
                <td className="px-4 py-3 font-body text-xs text-oj-ink/70">
                  {new Date(order.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                </td>
                <td className="px-4 py-3 font-body text-xs text-oj-ink/80">{order.email}</td>
                <td className="px-4 py-3 font-body text-xs">{order.items?.reduce((n: number, i: Doc) => n + i.quantity, 0)}</td>
                <td className="px-4 py-3 font-body text-sm">{formatPaise(order.amounts?.totalPaise ?? 0)}</td>
                <td className="px-4 py-3 font-body text-xs text-oj-ink/70">
                  {order.payment?.provider} · {order.payment?.status}
                </td>
                <td className="px-4 py-3">
                  <StatusChip value={order.status} />
                </td>
              </tr>
            ))}
            {items.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center font-body text-sm text-oj-ink/75">
                  No orders match.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
