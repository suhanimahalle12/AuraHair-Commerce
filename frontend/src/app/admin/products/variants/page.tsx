"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AInput, Money, useAdminApi } from "@/components/admin/kit";

interface VariantRow {
  _id: string;
  name: string;
  variants: { sku: string; label: string; pricePaise: number; stockOnHand: number; isDefault?: boolean }[];
}

/**
 * Products → Variants: a flat, searchable read view across every product's
 * variants (sizes/SKUs). Variants are still edited on the product itself
 * (each is embedded per CLAUDE.md §5) — this page links straight there.
 */
export default function ProductVariantsAdminPage() {
  const api = useAdminApi();
  const [items, setItems] = useState<VariantRow[]>([]);
  const [query, setQuery] = useState("");

  const load = useCallback(async () => {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    const data = await api<{ items: VariantRow[] }>(`/api/admin/products?${params}`);
    if (data) setItems(data.items);
  }, [api, query]);

  useEffect(() => {
    void load();
  }, [load]);

  const rows = items.flatMap((p) => p.variants.map((v) => ({ product: p, v })));

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-3xl font-500 text-oj-forest">Variants</h1>
        <p className="mt-1 font-body text-sm font-300 text-oj-ink/70">
          Every SKU across the catalog. Open a product to add, price or reorder its variants.
        </p>
      </div>

      <div className="max-w-xs">
        <AInput type="search" placeholder="Search product, SKU…" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>

      <div className="overflow-x-auto border border-oj-forest/15 bg-white/60">
        <table className="w-full text-left font-body text-sm">
          <thead>
            <tr className="border-b border-oj-forest/15 text-[11px] uppercase tracking-[0.1em] text-oj-ink/60">
              <th className="px-4 py-3 font-600">Product</th>
              <th className="px-4 py-3 font-600">SKU</th>
              <th className="px-4 py-3 font-600">Label</th>
              <th className="px-4 py-3 font-600">Price</th>
              <th className="px-4 py-3 font-600">Stock</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ product, v }) => (
              <tr key={v.sku} className="border-b border-oj-forest/10 last:border-0">
                <td className="px-4 py-3">
                  <Link href="/admin/products" className="text-oj-forest hover:text-oj-gold">
                    {product.name}
                  </Link>
                </td>
                <td className="px-4 py-3 text-oj-ink/70">{v.sku}</td>
                <td className="px-4 py-3 text-oj-ink/70">
                  {v.label}
                  {v.isDefault ? <span className="ml-2 text-[10px] uppercase tracking-[0.08em] text-oj-gold">Default</span> : null}
                </td>
                <td className="px-4 py-3 text-oj-ink/70">
                  <Money paise={v.pricePaise} />
                </td>
                <td className="px-4 py-3 text-oj-ink/70">{v.stockOnHand}</td>
              </tr>
            ))}
            {rows.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-oj-ink/50">
                  No variants found.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
