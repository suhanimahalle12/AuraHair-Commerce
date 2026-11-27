"use client";

import { useCallback, useEffect, useState } from "react";
import { AButton, AField, AInput, useAdminApi } from "@/components/admin/kit";
import { useToast } from "@/components/ui/ToastProvider";

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- settings document
type Doc = Record<string, any>;

export default function GeneralSettingsPage() {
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

  if (!doc) {
    return <p className="font-body text-sm text-oj-ink/75" aria-busy="true">Loading settings…</p>;
  }

  async function save() {
    setSaving(true);
    const payload: Doc = {
      ...doc,
      storeName: doc!.storeName,
      legalName: doc!.legalName ?? "",
      supportEmail: doc!.supportEmail ?? "",
      contactNotificationEmail: doc!.contactNotificationEmail ?? "",
      phone: doc!.phone ?? "",
      googleBusinessProfileUrl: doc!.googleBusinessProfileUrl ?? "",
      address: doc!.address ?? {},
    };
    const res = await api<{ settings: Doc }>("/api/admin/settings", {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
    setSaving(false);
    if (res) {
      toast("General settings saved successfully.");
      setDoc(res.settings);
    }
  }

  const section = "border border-oj-forest/15 bg-white/40 p-6 flex flex-col gap-4";
  const h2 = "font-display text-xl font-500 text-oj-forest";

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-3xl font-500 text-oj-forest">General Settings</h1>
        <p className="mt-1 font-body text-sm font-300 text-oj-ink/70">
          Manage basic store information, contact info, and legal address details.
        </p>
      </div>

      <section className={section} aria-label="Store identity">
        <h2 className={h2}>Store Identity &amp; Contact Details</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <AField label="Store Name">
            <AInput value={doc.storeName ?? ""} onChange={(e) => set({ storeName: e.target.value })} />
          </AField>
          <AField label="Legal Entity Name">
            <AInput value={doc.legalName ?? ""} onChange={(e) => set({ legalName: e.target.value })} />
          </AField>
          <AField label="Support Email">
            <AInput value={doc.supportEmail ?? ""} onChange={(e) => set({ supportEmail: e.target.value })} />
          </AField>
          <AField label="Contact-form Notifications Email">
            <AInput value={doc.contactNotificationEmail ?? ""} onChange={(e) => set({ contactNotificationEmail: e.target.value })} />
          </AField>
          <AField label="Support Phone Number">
            <AInput value={doc.phone ?? ""} onChange={(e) => set({ phone: e.target.value })} />
          </AField>
          <AField label="Google Business Profile URL">
            <AInput value={doc.googleBusinessProfileUrl ?? ""} onChange={(e) => set({ googleBusinessProfileUrl: e.target.value })} />
          </AField>
        </div>
      </section>

      <section className={section} aria-label="Store address">
        <h2 className={h2}>Registered Business Address</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <AField label="Address Line 1">
            <AInput value={doc.address?.line1 ?? ""} onChange={(e) => set({ address: { ...doc.address, line1: e.target.value } })} />
          </AField>
          <AField label="City">
            <AInput value={doc.address?.city ?? ""} onChange={(e) => set({ address: { ...doc.address, city: e.target.value } })} />
          </AField>
          <AField label="Postal / PIN Code">
            <AInput value={doc.address?.postalCode ?? ""} onChange={(e) => set({ address: { ...doc.address, postalCode: e.target.value } })} />
          </AField>
          <AField label="State / Province">
            <AInput value={doc.address?.state ?? ""} onChange={(e) => set({ address: { ...doc.address, state: e.target.value } })} />
          </AField>
          <AField label="Country">
            <AInput value={doc.address?.country ?? "India"} onChange={(e) => set({ address: { ...doc.address, country: e.target.value } })} />
          </AField>
        </div>
      </section>

      <div>
        <AButton onClick={() => void save()} disabled={saving}>
          {saving ? "Saving…" : "Save General Settings"}
        </AButton>
      </div>
    </div>
  );
}
