"use client";

import { useCallback, useEffect, useState } from "react";
import { ResourceManager } from "@/components/admin/ResourceManager";
import {
  AButton,
  AField,
  AInput,
  ASelect,
  AToggle,
  RupeeInput,
  StatusChip,
  useAdminApi,
} from "@/components/admin/kit";
import { useToast } from "@/components/ui/ToastProvider";
import { formatPaise } from "@/lib/money";

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- settings document
type Doc = Record<string, any>;

function StoreSettings() {
  const api = useAdminApi();
  const { toast } = useToast();
  const [doc, setDoc] = useState<Doc | null>(null);
  const [secrets, setSecrets] = useState<Doc>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void (async () => {
      const res = await api<{ settings: Doc }>("/api/admin/settings");
      if (res) setDoc(res.settings ?? {});
    })();
  }, [api]);

  const set = useCallback((patch: Doc) => setDoc((d) => ({ ...(d ?? {}), ...patch })), []);

  if (!doc) return <p className="font-body text-sm text-oj-ink/75" aria-busy="true">Loading settings…</p>;

  async function save() {
    setSaving(true);
    const payload: Doc = {
      storeName: doc!.storeName,
      legalName: doc!.legalName ?? "",
      tagline: doc!.tagline ?? "",
      supportEmail: doc!.supportEmail ?? "",
      contactNotificationEmail: doc!.contactNotificationEmail ?? "",
      phone: doc!.phone ?? "",
      address: doc!.address ?? {},
      social: doc!.social ?? {},
      googleBusinessProfileUrl: doc!.googleBusinessProfileUrl ?? "",
      brandFacts: doc!.brandFacts ?? {},
      codEnabled: Boolean(doc!.codEnabled),
      freeShippingThresholdPaise: doc!.freeShippingThresholdPaise ?? 0,
      loyalty: doc!.loyalty ?? {},
      email: doc!.email ?? {},
    };
    if (Object.values(secrets).some(Boolean)) payload.paymentSecrets = secrets;
    const res = await api<{ settings: Doc }>("/api/admin/settings", {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
    setSaving(false);
    if (res) {
      toast("Settings saved — live immediately.");
      setDoc(res.settings);
      setSecrets({});
    }
  }

  const keyStatus = doc.paymentKeyStatus ?? {};
  const section = "border border-oj-forest/15 bg-white/40 p-6 flex flex-col gap-4";
  const h2 = "font-display text-xl font-500 text-oj-forest";

  return (
    <div className="flex flex-col gap-6">
      <section className={section} aria-label="Store identity">
        <h2 className={h2}>Store identity & NAP</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <AField label="Store name"><AInput value={doc.storeName ?? ""} onChange={(e) => set({ storeName: e.target.value })} /></AField>
          <AField label="Legal name"><AInput value={doc.legalName ?? ""} onChange={(e) => set({ legalName: e.target.value })} /></AField>
          <AField label="Support email"><AInput value={doc.supportEmail ?? ""} onChange={(e) => set({ supportEmail: e.target.value })} /></AField>
          <AField label="Contact-form notifications go to"><AInput value={doc.contactNotificationEmail ?? ""} onChange={(e) => set({ contactNotificationEmail: e.target.value })} /></AField>
          <AField label="Phone"><AInput value={doc.phone ?? ""} onChange={(e) => set({ phone: e.target.value })} /></AField>
          <AField label="Google Business Profile URL"><AInput value={doc.googleBusinessProfileUrl ?? ""} onChange={(e) => set({ googleBusinessProfileUrl: e.target.value })} /></AField>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <AField label="Address line 1"><AInput value={doc.address?.line1 ?? ""} onChange={(e) => set({ address: { ...doc.address, line1: e.target.value } })} /></AField>
          <AField label="City"><AInput value={doc.address?.city ?? ""} onChange={(e) => set({ address: { ...doc.address, city: e.target.value } })} /></AField>
          <AField label="PIN"><AInput value={doc.address?.postalCode ?? ""} onChange={(e) => set({ address: { ...doc.address, postalCode: e.target.value } })} /></AField>
        </div>
      </section>

      <section className={section} aria-label="Commerce">
        <h2 className={h2}>Commerce</h2>
        <div className="grid items-end gap-4 sm:grid-cols-3">
          <AToggle label="Cash on delivery enabled" checked={Boolean(doc.codEnabled)} onChange={(v) => set({ codEnabled: v })} />
          <AField label="Free shipping above (₹, 0 disables the bar)">
            <RupeeInput valuePaise={doc.freeShippingThresholdPaise ?? 0} onChange={(v) => set({ freeShippingThresholdPaise: v ?? 0 })} />
          </AField>
          <AField label="Loyalty points per ₹100">
            <AInput
              type="number"
              value={doc.loyalty?.pointsPer100Rupees ?? 5}
              onChange={(e) => set({ loyalty: { ...doc.loyalty, pointsPer100Rupees: Number(e.target.value) } })}
            />
          </AField>
        </div>
        <p className="font-body text-xs text-oj-ink/75">
          Redemption: {formatPaise(doc.loyalty?.redeemPaisePerPoint ?? 100)} per point · tiers:{" "}
          {(doc.loyalty?.tiers ?? []).map((t: Doc) => t.name).join(", ") || "none"}
        </p>
      </section>

      <section className={section} aria-label="Payment keys">
        <h2 className={h2}>Payment gateway keys</h2>
        <p className="font-body text-xs text-oj-ink/75">
          Stored encrypted (AES-256-GCM). Leave a field blank to keep the existing value. Env vars are
          the fallback when nothing is stored here.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <AField label={`Razorpay key id ${keyStatus.razorpayKeyId ? `(current: ${keyStatus.razorpayKeyId})` : ""}`}>
            <AInput value={secrets.razorpayKeyId ?? ""} onChange={(e) => setSecrets({ ...secrets, razorpayKeyId: e.target.value })} placeholder="rzp_test_…" />
          </AField>
          <AField label={`Razorpay key secret ${keyStatus.razorpayKeySecret ? "(set ✓)" : "(not set)"}`}>
            <AInput type="password" value={secrets.razorpayKeySecret ?? ""} onChange={(e) => setSecrets({ ...secrets, razorpayKeySecret: e.target.value })} />
          </AField>
          <AField label={`Razorpay webhook secret ${keyStatus.razorpayWebhookSecret ? "(set ✓)" : "(not set)"}`}>
            <AInput type="password" value={secrets.razorpayWebhookSecret ?? ""} onChange={(e) => setSecrets({ ...secrets, razorpayWebhookSecret: e.target.value })} />
          </AField>
          <AField label={`Stripe secret key ${keyStatus.stripeSecretKey ? "(set ✓)" : "(not set)"}`}>
            <AInput type="password" value={secrets.stripeSecretKey ?? ""} onChange={(e) => setSecrets({ ...secrets, stripeSecretKey: e.target.value })} />
          </AField>
        </div>
      </section>

      <section className={section} aria-label="Email voice">
        <h2 className={h2}>Transactional email voice</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <AField label="From name">
            <AInput value={doc.email?.fromName ?? ""} onChange={(e) => set({ email: { ...doc.email, fromName: e.target.value } })} placeholder="OJAS — Ayurvedic Atelier" />
          </AField>
          <AField label="Confirmation intro line">
            <AInput value={doc.email?.confirmationIntro ?? ""} onChange={(e) => set({ email: { ...doc.email, confirmationIntro: e.target.value } })} placeholder="Your ritual is confirmed." />
          </AField>
        </div>
      </section>

      <div>
        <AButton onClick={() => void save()} disabled={saving}>
          {saving ? "Saving…" : "Save all settings"}
        </AButton>
      </div>
    </div>
  );
}

function ShippingAndTax() {
  return (
    <div className="flex flex-col gap-10">
      <ResourceManager
        resource="shipping-methods"
        title="Shipping methods"
        singular="Method"
        searchable={false}
        columns={[
          { key: "name", label: "Name" },
          { key: "ratePaise", label: "Rate", render: (d) => (d.ratePaise === 0 ? "Free" : formatPaise(d.ratePaise)) },
          { key: "freeAbovePaise", label: "Free above", render: (d) => (d.freeAbovePaise ? formatPaise(d.freeAbovePaise) : "—") },
          { key: "active", label: "Status", render: (d) => <StatusChip value={d.active ? "active" : "inactive"} /> },
        ]}
        emptyDoc={() => ({ name: "", description: "", ratePaise: 0, freeAbovePaise: null, etaDaysMin: 2, etaDaysMax: 7, active: true, order: 0, zone: { countries: ["IN"], states: [] } })}
        renderForm={(doc, set) => (
          <>
            <AField label="Name"><AInput value={doc.name ?? ""} onChange={(e) => set({ name: e.target.value })} /></AField>
            <AField label="Description"><AInput value={doc.description ?? ""} onChange={(e) => set({ description: e.target.value })} /></AField>
            <div className="grid grid-cols-2 gap-4">
              <AField label="Rate (₹)"><RupeeInput valuePaise={doc.ratePaise ?? 0} onChange={(v) => set({ ratePaise: v ?? 0 })} /></AField>
              <AField label="Free above (₹, blank = never)"><RupeeInput valuePaise={doc.freeAbovePaise} onChange={(v) => set({ freeAbovePaise: v })} /></AField>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <AField label="ETA min (days)"><AInput type="number" value={doc.etaDaysMin ?? ""} onChange={(e) => set({ etaDaysMin: e.target.value === "" ? null : Number(e.target.value) })} /></AField>
              <AField label="ETA max (days)"><AInput type="number" value={doc.etaDaysMax ?? ""} onChange={(e) => set({ etaDaysMax: e.target.value === "" ? null : Number(e.target.value) })} /></AField>
            </div>
            <AToggle label="Active" checked={Boolean(doc.active)} onChange={(v) => set({ active: v })} />
          </>
        )}
        toPayload={(doc) => ({
          name: doc.name,
          description: doc.description ?? "",
          ratePaise: doc.ratePaise ?? 0,
          freeAbovePaise: doc.freeAbovePaise ?? null,
          etaDaysMin: doc.etaDaysMin ?? null,
          etaDaysMax: doc.etaDaysMax ?? null,
          active: Boolean(doc.active),
          order: doc.order ?? 0,
          zone: doc.zone ?? { countries: ["IN"], states: [] },
        })}
      />
      <ResourceManager
        resource="tax-rules"
        title="Tax rules"
        singular="Rule"
        searchable={false}
        columns={[
          { key: "name", label: "Name" },
          { key: "rateBps", label: "Rate", render: (d) => `${(d.rateBps ?? 0) / 100}%` },
          { key: "active", label: "Status", render: (d) => <StatusChip value={d.active ? "active" : "inactive"} /> },
        ]}
        emptyDoc={() => ({ name: "", rateBps: 1800, country: "IN", priority: 1, active: true })}
        renderForm={(doc, set) => (
          <>
            <AField label="Name"><AInput value={doc.name ?? ""} onChange={(e) => set({ name: e.target.value })} /></AField>
            <AField label="Rate (%)" hint="Prices are GST-inclusive; this drives the receipt breakdown">
              <AInput type="number" value={(doc.rateBps ?? 0) / 100} onChange={(e) => set({ rateBps: Math.round(Number(e.target.value) * 100) })} />
            </AField>
            <AToggle label="Active" checked={Boolean(doc.active)} onChange={(v) => set({ active: v })} />
          </>
        )}
        toPayload={(doc) => ({
          name: doc.name,
          rateBps: doc.rateBps ?? 0,
          country: doc.country ?? "IN",
          priority: doc.priority ?? 1,
          active: Boolean(doc.active),
        })}
      />
    </div>
  );
}

function AdminUsers() {
  const api = useAdminApi();
  const { toast } = useToast();
  const [items, setItems] = useState<Doc[]>([]);
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "support" });

  const load = useCallback(async () => {
    const data = await api<{ items: Doc[] }>("/api/admin/users");
    if (data) setItems(data.items);
  }, [api]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="flex flex-col gap-6">
      <section className="border border-oj-forest/15 bg-white/40 p-6">
        <h2 className="mb-4 font-display text-xl font-500 text-oj-forest">Admin users</h2>
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-oj-forest/15">
              {["Name", "Email", "Role", "Status", ""].map((h, i) => (
                <th key={i} className="px-3 py-2 font-body text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {items.map((u) => (
              <tr key={u._id} className="border-b border-oj-forest/10 last:border-0">
                <td className="px-3 py-2.5 font-body text-sm font-600 text-oj-forest">{u.name}</td>
                <td className="px-3 py-2.5 font-body text-sm">{u.email}</td>
                <td className="px-3 py-2.5">
                  <ASelect
                    value={u.role}
                    onChange={async (e) => {
                      const res = await api<{ item: Doc }>(`/api/admin/users/${u._id}`, {
                        method: "PATCH",
                        body: JSON.stringify({ role: e.target.value }),
                      });
                      if (res) {
                        toast("Role updated.");
                        void load();
                      }
                    }}
                    style={{ maxWidth: 140 }}
                  >
                    <option value="support">support</option>
                    <option value="manager">manager</option>
                    <option value="owner">owner</option>
                  </ASelect>
                </td>
                <td className="px-3 py-2.5"><StatusChip value={u.active === false ? "inactive" : "active"} /></td>
                <td className="px-3 py-2.5 text-right">
                  <AButton
                    tone={u.active === false ? "ghost" : "danger"}
                    onClick={async () => {
                      const res = await api<{ item: Doc }>(`/api/admin/users/${u._id}`, {
                        method: "PATCH",
                        body: JSON.stringify({ active: u.active === false }),
                      });
                      if (res) {
                        toast(u.active === false ? "Reactivated." : "Deactivated.");
                        void load();
                      }
                    }}
                  >
                    {u.active === false ? "Reactivate" : "Deactivate"}
                  </AButton>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="border border-oj-forest/15 bg-white/40 p-6">
        <h2 className="mb-4 font-display text-xl font-500 text-oj-forest">Invite an admin</h2>
        <div className="grid gap-4 sm:grid-cols-4">
          <AField label="Name"><AInput value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></AField>
          <AField label="Email"><AInput value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></AField>
          <AField label="Temp password"><AInput type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></AField>
          <AField label="Role">
            <ASelect value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              <option value="support">support</option>
              <option value="manager">manager</option>
              <option value="owner">owner</option>
            </ASelect>
          </AField>
        </div>
        <div className="mt-4">
          <AButton
            onClick={async () => {
              const res = await api<{ item: Doc }>("/api/admin/users", {
                method: "POST",
                body: JSON.stringify(form),
              });
              if (res) {
                toast("Admin user created.");
                setForm({ name: "", email: "", password: "", role: "support" });
                void load();
              }
            }}
          >
            Create admin
          </AButton>
        </div>
      </section>
    </div>
  );
}

export default function SettingsAdminPage() {
  const [tab, setTab] = useState<"store" | "shipping" | "users">("store");
  const tabs = [
    { key: "store", label: "Store & payments" },
    { key: "shipping", label: "Shipping & tax" },
    { key: "users", label: "Admin users" },
  ] as const;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-3xl font-500 text-oj-forest">Settings</h1>
        <p className="mt-1 font-body text-sm font-300 text-oj-ink/70">
          Owner-only writes. Payment keys are encrypted at rest.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`border px-5 py-2.5 font-body text-[11px] font-600 uppercase tracking-[0.16em] transition-colors ${
              tab === t.key ? "border-oj-gold bg-oj-gold/10 text-oj-forest" : "border-oj-forest/20 text-oj-ink/75 hover:text-oj-gold"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tab === "store" ? <StoreSettings /> : tab === "shipping" ? <ShippingAndTax /> : <AdminUsers />}
    </div>
  );
}
