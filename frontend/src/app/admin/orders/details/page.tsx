"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AInput, StatusChip, useAdminApi } from "@/components/admin/kit";
import { formatPaise } from "@/lib/money";

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- admin document listing
type Doc = Record<string, any>;

/**
 * Orders → Order Details. There's no single "details" page without choosing
 * an order first — the real record lives at /admin/orders/[orderNumber].
 * This is a search jump-off so the sidebar entry always lands somewhere useful.
 */
export default function OrderDetailsJumpPage() {
  const api = useAdminApi();
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<Doc[]>([]);

  const load = useCallback(async () => {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    const data = await api<{ items: Doc[] }>(`/api/admin/orders?${params}`);
    if (data) setItems(data.items.slice(0, 10));
  }, [api, query]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-3xl font-500 text-oj-forest">Order details</h1>
        <p className="mt-1 max-w-xl font-body text-sm font-300 text-oj-ink/70">
          Search for an order to open its full record — items, status history, invoice and packing slip.
        </p>
      </div>

      <div className="max-w-sm">
        <AInput type="search" placeholder="OJ-2026-000123 or email…" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>

      <div className="flex flex-col divide-y divide-oj-forest/10 border border-oj-forest/15 bg-white/60">
        {items.map((o) => (
          <Link
            key={o.orderNumber}
            href={`/admin/orders/${o.orderNumber}`}
            className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-oj-gold/5"
          >
            <span className="font-body text-sm font-600 text-oj-forest">{o.orderNumber}</span>
            <span className="font-body text-xs text-oj-ink/60">{o.email}</span>
            <StatusChip value={o.status} />
            <span className="font-body text-sm text-oj-ink/70">{formatPaise(o.amounts?.totalPaise ?? 0)}</span>
          </Link>
        ))}
        {items.length === 0 ? (
          <p className="px-4 py-8 text-center font-body text-sm text-oj-ink/60">No orders match.</p>
        ) : null}
      </div>
    </div>
  );
}
