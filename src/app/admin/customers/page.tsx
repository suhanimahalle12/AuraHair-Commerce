"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AInput, useAdminApi } from "@/components/admin/kit";
import { formatPaise } from "@/lib/money";

interface Row {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  segments: string[];
  orderCount: number;
  ltvPaise: number;
}

export default function CustomersAdminPage() {
  const api = useAdminApi();
  const [items, setItems] = useState<Row[]>([]);
  const [query, setQuery] = useState("");
  const [segment, setSegment] = useState("");

  const load = useCallback(async () => {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (segment) params.set("segment", segment);
    const data = await api<{ items: Row[] }>(`/api/admin/customers?${params}`);
    if (data) setItems(data.items);
  }, [api, query, segment]);

  useEffect(() => {
    void load();
  }, [load]);

  const exportUrl = `/api/admin/customers?format=csv${segment ? `&segment=${encodeURIComponent(segment)}` : ""}${query ? `&q=${encodeURIComponent(query)}` : ""}`;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-500 text-oj-forest">Customers</h1>
          <p className="mt-1 font-body text-sm font-300 text-oj-ink/70">
            Lifetime value across settled orders; tag segments from the detail view.
          </p>
        </div>
        <a href={exportUrl} className="border border-oj-forest/30 px-4 py-2.5 font-body text-[11px] font-600 uppercase tracking-[0.16em] text-oj-forest hover:border-oj-gold hover:text-oj-gold">
          Export CSV
        </a>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="max-w-xs flex-1">
          <AInput type="search" placeholder="Name or email…" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <div className="max-w-45" style={{ maxWidth: 200 }}>
          <AInput placeholder="Filter by segment…" value={segment} onChange={(e) => setSegment(e.target.value)} />
        </div>
      </div>

      <div className="overflow-x-auto border border-oj-forest/15 bg-white/40">
        <table className="w-full min-w-[680px] text-left">
          <thead>
            <tr className="border-b border-oj-forest/15">
              {["Customer", "Joined", "Segments", "Orders", "Lifetime value"].map((h) => (
                <th key={h} className="px-4 py-3 font-body text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/60">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {items.map((c) => (
              <tr key={c.id} className="border-b border-oj-forest/10 last:border-0">
                <td className="px-4 py-3">
                  <Link href={`/admin/customers/${c.id}`} className="font-body text-sm font-600 text-oj-forest underline-offset-4 hover:text-oj-gold hover:underline">
                    {c.name}
                  </Link>
                  <p className="font-body text-xs text-oj-ink/60">{c.email}</p>
                </td>
                <td className="px-4 py-3 font-body text-xs text-oj-ink/70">
                  {new Date(c.createdAt).toLocaleDateString("en-IN", { dateStyle: "medium" })}
                </td>
                <td className="px-4 py-3 font-body text-xs">
                  {c.segments.length > 0 ? c.segments.join(", ") : "—"}
                </td>
                <td className="px-4 py-3 font-body text-sm">{c.orderCount}</td>
                <td className="px-4 py-3 font-body text-sm">{formatPaise(c.ltvPaise)}</td>
              </tr>
            ))}
            {items.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center font-body text-sm text-oj-ink/50">
                  No customers match.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
