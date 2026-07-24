"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AInput, useAdminApi } from "@/components/admin/kit";

interface Row {
  id: string;
  name: string;
  email: string;
}

/**
 * Customers → Customer Detail. There's no single "detail" page without
 * choosing a customer first — the real record lives at /admin/customers/[id].
 * This is a search jump-off so the sidebar entry always lands somewhere useful.
 */
export default function CustomerDetailJumpPage() {
  const api = useAdminApi();
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<Row[]>([]);

  const load = useCallback(async () => {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    const data = await api<{ items: Row[] }>(`/api/admin/customers?${params}`);
    if (data) setItems(data.items.slice(0, 10));
  }, [api, query]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-3xl font-500 text-oj-forest">Customer detail</h1>
        <p className="mt-1 max-w-xl font-body text-sm font-300 text-oj-ink/70">
          Search for a customer to open their record — order history, LTV and segment tags.
        </p>
      </div>

      <div className="max-w-sm">
        <AInput type="search" placeholder="Search name or email…" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>

      <div className="flex flex-col divide-y divide-oj-forest/10 border border-oj-forest/15 bg-white/60">
        {items.map((c) => (
          <Link key={c.id} href={`/admin/customers/${c.id}`} className="flex items-center justify-between px-4 py-3 hover:bg-oj-gold/5">
            <span className="font-body text-sm font-600 text-oj-forest">{c.name}</span>
            <span className="font-body text-xs text-oj-ink/60">{c.email}</span>
          </Link>
        ))}
        {items.length === 0 ? (
          <p className="px-4 py-8 text-center font-body text-sm text-oj-ink/60">No customers match.</p>
        ) : null}
      </div>
    </div>
  );
}
