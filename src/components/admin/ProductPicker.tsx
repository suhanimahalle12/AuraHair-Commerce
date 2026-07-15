"use client";

import { useEffect, useState } from "react";
import { AInput, useAdminApi } from "@/components/admin/kit";

interface ProductOption {
  _id: string;
  name: string;
  status: string;
}

/** Multi-select product picker (curated collections/concerns/related products). */
export function ProductPicker({
  selected,
  onChange,
  label = "Products",
}: {
  selected: string[];
  onChange: (ids: string[]) => void;
  label?: string;
}) {
  const api = useAdminApi();
  const [options, setOptions] = useState<ProductOption[]>([]);
  const [query, setQuery] = useState("");

  useEffect(() => {
    void (async () => {
      const data = await api<{ items: ProductOption[] }>("/api/admin/products");
      if (data) setOptions(data.items);
    })();
  }, [api]);

  const visible = options.filter((o) => o.name.toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="flex flex-col gap-2">
      <span className="font-body text-[10px] font-700 uppercase tracking-[0.18em] text-oj-forest">
        {label} ({selected.length} selected)
      </span>
      <AInput type="search" placeholder="Filter products…" value={query} onChange={(e) => setQuery(e.target.value)} />
      <div className="max-h-52 overflow-y-auto border border-oj-forest/15 bg-white/50 p-2">
        {visible.map((o) => {
          const checked = selected.includes(o._id);
          return (
            <label key={o._id} className="flex cursor-pointer items-center gap-2.5 px-2 py-1.5 font-body text-sm text-oj-ink hover:bg-oj-sand/30">
              <input
                type="checkbox"
                checked={checked}
                onChange={() =>
                  onChange(checked ? selected.filter((id) => id !== o._id) : [...selected, o._id])
                }
                className="h-4 w-4 accent-oj-forest"
              />
              <span className="min-w-0 truncate">{o.name}</span>
              {o.status !== "active" ? (
                <span className="ml-auto font-body text-[10px] uppercase text-oj-ink/40">{o.status}</span>
              ) : null}
            </label>
          );
        })}
        {visible.length === 0 ? (
          <p className="px-2 py-3 font-body text-xs text-oj-ink/50">No products match.</p>
        ) : null}
      </div>
    </div>
  );
}
