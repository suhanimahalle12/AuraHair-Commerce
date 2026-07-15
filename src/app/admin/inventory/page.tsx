"use client";

import { useCallback, useEffect, useState } from "react";
import { AButton, AField, AInput, AToggle, useAdminApi } from "@/components/admin/kit";
import { useToast } from "@/components/ui/ToastProvider";

interface Row {
  productId: string;
  productName: string;
  sku: string;
  label: string;
  stockOnHand: number;
  stockReserved: number;
  sellable: number;
  low: boolean;
}

export default function InventoryAdminPage() {
  const api = useAdminApi();
  const { toast } = useToast();
  const [items, setItems] = useState<Row[]>([]);
  const [lowOnly, setLowOnly] = useState(false);
  const [adjusting, setAdjusting] = useState<Row | null>(null);
  const [delta, setDelta] = useState(0);
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const data = await api<{ items: Row[] }>(`/api/admin/inventory${lowOnly ? "?low=1" : ""}`);
    if (data) setItems(data.items);
  }, [api, lowOnly]);

  useEffect(() => {
    void load();
  }, [load]);

  async function saveAdjustment() {
    if (!adjusting) return;
    setSaving(true);
    const res = await api<{ sku: string; stockOnHand: number }>("/api/admin/inventory", {
      method: "POST",
      body: JSON.stringify({ productId: adjusting.productId, sku: adjusting.sku, delta, reason }),
    });
    setSaving(false);
    if (res) {
      toast(`${res.sku} → ${res.stockOnHand} on hand (audited).`);
      setAdjusting(null);
      setDelta(0);
      setReason("");
      void load();
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-500 text-oj-forest">Inventory</h1>
          <p className="mt-1 font-body text-sm font-300 text-oj-ink/70">
            Every adjustment requires a reason and lands in the audit log.
          </p>
        </div>
        <AToggle label="Low stock only (< 10 sellable)" checked={lowOnly} onChange={setLowOnly} />
      </div>

      <div className="overflow-x-auto border border-oj-forest/15 bg-white/40">
        <table className="w-full min-w-[680px] text-left">
          <thead>
            <tr className="border-b border-oj-forest/15">
              {["Product", "SKU", "On hand", "Reserved", "Sellable", ""].map((h, i) => (
                <th key={i} className="px-4 py-3 font-body text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/60">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {items.map((row) => (
              <tr key={row.sku} className={`border-b border-oj-forest/10 last:border-0 ${row.low ? "bg-red-50/50" : ""}`}>
                <td className="px-4 py-3 font-body text-sm font-600 text-oj-forest">
                  {row.productName} <span className="font-300 text-oj-ink/50">({row.label})</span>
                </td>
                <td className="px-4 py-3 font-body text-xs">{row.sku}</td>
                <td className="px-4 py-3 font-body text-sm">{row.stockOnHand}</td>
                <td className="px-4 py-3 font-body text-sm text-oj-ink/60">{row.stockReserved}</td>
                <td className={`px-4 py-3 font-body text-sm ${row.low ? "font-700 text-red-900" : ""}`}>
                  {row.sellable}
                </td>
                <td className="px-4 py-3 text-right">
                  <AButton tone="ghost" onClick={() => setAdjusting(row)}>
                    Adjust
                  </AButton>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {adjusting ? (
        <div className="fixed inset-0 z-[85] flex items-center justify-center bg-oj-forest-deep/40 backdrop-blur-[2px]" role="dialog" aria-modal="true">
          <div className="w-full max-w-md border border-oj-forest/15 bg-oj-cream p-6 shadow-2xl">
            <h2 className="font-display text-xl font-500 text-oj-forest">
              Adjust {adjusting.sku}
            </h2>
            <p className="mt-1 font-body text-xs text-oj-ink/60">
              Currently {adjusting.stockOnHand} on hand ({adjusting.stockReserved} reserved).
            </p>
            <div className="mt-4 flex flex-col gap-4">
              <AField label="Change (+ received / − damaged etc.)">
                <AInput type="number" value={delta} onChange={(e) => setDelta(Number(e.target.value))} />
              </AField>
              <AField label="Reason (required, audited)">
                <AInput value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. July batch received" />
              </AField>
              <p className="font-body text-xs text-oj-ink/60">
                Result: <strong className="text-oj-forest">{adjusting.stockOnHand + delta}</strong> on hand
              </p>
            </div>
            <div className="mt-5 flex justify-end gap-3">
              <AButton tone="ghost" onClick={() => setAdjusting(null)}>Cancel</AButton>
              <AButton onClick={() => void saveAdjustment()} disabled={saving || delta === 0 || reason.trim().length < 3}>
                {saving ? "Saving…" : "Apply adjustment"}
              </AButton>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
