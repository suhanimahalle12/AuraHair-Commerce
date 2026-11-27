"use client";

import { useCallback, useEffect, useState } from "react";
import { ResourceManager } from "@/components/admin/ResourceManager";
import { AButton, AField, AInput, AToggle, RupeeInput, StatusChip, useAdminApi } from "@/components/admin/kit";
import { useToast } from "@/components/ui/ToastProvider";
import { formatPaise } from "@/lib/money";

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- settings document
type Doc = Record<string, any>;

export default function ShippingSettingsPage() {
  const api = useAdminApi();
  const { toast } = useToast();
  const [doc, setDoc] = useState<Doc | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void (async () => {
      const res = await api<{ settings: Doc }>("/api/admin/settings");
      if (res) setDoc(res.settings ?? {});
    })();
  }, [api]);

  const set = useCallback((patch: Doc) => setDoc((d) => ({ ...(d ?? {}), ...patch })), []);

  async function saveThreshold() {
    if (!doc) return;
    setSaving(true);
    const payload: Doc = {
      ...doc,
      freeShippingThresholdPaise: doc.freeShippingThresholdPaise ?? 0,
    };
    const res = await api<{ settings: Doc }>("/api/admin/settings", {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
    setSaving(false);
    if (res) {
      toast("Free shipping threshold updated.");
      setDoc(res.settings);
    }
  }

  const section = "border border-oj-forest/15 bg-white/40 p-6 flex flex-col gap-4";
  const h2 = "font-display text-xl font-500 text-oj-forest";

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-3xl font-500 text-oj-forest">Shipping Settings</h1>
        <p className="mt-1 font-body text-sm font-300 text-oj-ink/70">
          Configure store shipping rates, free shipping rules, and delivery methods.
        </p>
      </div>

      <section className={section} aria-label="Free Shipping Policy">
        <h2 className={h2}>Free Shipping Threshold</h2>
        <div className="grid items-end gap-4 sm:grid-cols-2">
          <AField label="Free shipping threshold (₹, 0 disables threshold bar)">
            <RupeeInput
              valuePaise={doc?.freeShippingThresholdPaise ?? 0}
              onChange={(v) => set({ freeShippingThresholdPaise: v ?? 0 })}
            />
          </AField>
          <div>
            <AButton onClick={() => void saveThreshold()} disabled={saving}>
              {saving ? "Saving…" : "Update Threshold"}
            </AButton>
          </div>
        </div>
      </section>

      <div className="flex flex-col gap-4">
        <ResourceManager
          resource="shipping-methods"
          title="Shipping Methods"
          singular="Shipping Method"
          searchable={false}
          columns={[
            { key: "name", label: "Name" },
            { key: "ratePaise", label: "Rate", render: (d) => (d.ratePaise === 0 ? "Free" : formatPaise(d.ratePaise)) },
            { key: "freeAbovePaise", label: "Free Above", render: (d) => (d.freeAbovePaise ? formatPaise(d.freeAbovePaise) : "—") },
            { key: "active", label: "Status", render: (d) => <StatusChip value={d.active ? "active" : "inactive"} /> },
          ]}
          emptyDoc={() => ({
            name: "",
            description: "",
            ratePaise: 0,
            freeAbovePaise: null,
            etaDaysMin: 2,
            etaDaysMax: 7,
            active: true,
            order: 0,
            zone: { countries: ["IN"], states: [] },
          })}
          renderForm={(d, setForm) => (
            <>
              <AField label="Method Name"><AInput value={d.name ?? ""} onChange={(e) => setForm({ name: e.target.value })} /></AField>
              <AField label="Description"><AInput value={d.description ?? ""} onChange={(e) => setForm({ description: e.target.value })} /></AField>
              <div className="grid grid-cols-2 gap-4">
                <AField label="Rate (₹)"><RupeeInput valuePaise={d.ratePaise ?? 0} onChange={(v) => setForm({ ratePaise: v ?? 0 })} /></AField>
                <AField label="Free Above (₹, blank = never)"><RupeeInput valuePaise={d.freeAbovePaise} onChange={(v) => setForm({ freeAbovePaise: v })} /></AField>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <AField label="ETA Min (days)"><AInput type="number" value={d.etaDaysMin ?? ""} onChange={(e) => setForm({ etaDaysMin: e.target.value === "" ? null : Number(e.target.value) })} /></AField>
                <AField label="ETA Max (days)"><AInput type="number" value={d.etaDaysMax ?? ""} onChange={(e) => setForm({ etaDaysMax: e.target.value === "" ? null : Number(e.target.value) })} /></AField>
              </div>
              <AToggle label="Active" checked={Boolean(d.active)} onChange={(v) => setForm({ active: v })} />
            </>
          )}
          toPayload={(d) => ({
            name: d.name,
            description: d.description ?? "",
            ratePaise: d.ratePaise ?? 0,
            freeAbovePaise: d.freeAbovePaise ?? null,
            etaDaysMin: d.etaDaysMin ?? null,
            etaDaysMax: d.etaDaysMax ?? null,
            active: Boolean(d.active),
            order: d.order ?? 0,
            zone: d.zone ?? { countries: ["IN"], states: [] },
          })}
        />
      </div>
    </div>
  );
}
