"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AButton, AInput, StatusChip, useAdminApi } from "@/components/admin/kit";
import { formatPaise } from "@/lib/money";

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- admin document listing
type Doc = Record<string, any>;

export default function OrderDetailsJumpPage() {
  const api = useAdminApi();
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<Doc[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    const data = await api<{ items: Doc[] }>(`/api/admin/orders?${params}`);
    if (data) setItems(data.items.slice(0, 15));
    setLoading(false);
  }, [api, query]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-3xl font-500 text-oj-forest">Order Details</h1>
        <p className="mt-1 max-w-2xl font-body text-sm font-300 text-oj-ink/70">
          Select or search for any order ID below to open its dedicated 4-card Order Details page (Order Summary, Customer Information, Shipping Address, Billing Information).
        </p>
      </div>

      <div className="max-w-md">
        <AInput
          type="search"
          placeholder="Search Order # (e.g. OJ-2026-000104), Name, or Email..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {loading ? (
        <p className="font-body text-sm text-oj-ink/75" aria-busy="true">Loading orders…</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((o) => {
            const addr = o.shippingAddress ?? {};
            return (
              <div
                key={o.orderNumber}
                className="flex flex-col justify-between border border-oj-forest/15 bg-white/60 p-5 transition-all hover:border-oj-gold hover:shadow-md"
              >
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-base font-700 text-oj-forest">
                      {o.orderNumber}
                    </span>
                    <StatusChip value={o.status} />
                  </div>

                  <p className="font-body text-sm font-600 text-oj-forest mt-1">
                    {addr.fullName || "Customer Record"}
                  </p>
                  <p className="font-body text-xs text-oj-ink/70">{o.email}</p>

                  <div className="mt-2 flex items-center justify-between border-t border-oj-forest/10 pt-2 font-body text-xs text-oj-ink/80">
                    <span>
                      {new Date(o.createdAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                    <span className="font-600 text-oj-forest">
                      {formatPaise(o.amounts?.totalPaise ?? 0)}
                    </span>
                  </div>
                </div>

                <div className="mt-4 pt-2">
                  <Link href={`/admin/orders/${o.orderNumber}`}>
                    <AButton className="w-full text-center">
                      View Dedicated Order Details →
                    </AButton>
                  </Link>
                </div>
              </div>
            );
          })}

          {items.length === 0 ? (
            <p className="col-span-full px-4 py-12 text-center font-body text-sm text-oj-ink/60">
              No orders match your search criteria.
            </p>
          ) : null}
        </div>
      )}
    </div>
  );
}
