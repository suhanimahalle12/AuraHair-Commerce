"use client";

import { useCallback, useEffect, useState } from "react";
import { AButton, AField, AInput, useAdminApi } from "@/components/admin/kit";
import { useToast } from "@/components/ui/ToastProvider";

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- settings document
type Doc = Record<string, any>;

export default function BrandSettingsPage() {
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
      tagline: doc!.tagline ?? "",
      brandFacts: doc!.brandFacts ?? {},
      email: doc!.email ?? {},
    };
    const res = await api<{ settings: Doc }>("/api/admin/settings", {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
    setSaving(false);
    if (res) {
      toast("Brand settings saved successfully.");
      setDoc(res.settings);
    }
  }

  const section = "border border-oj-forest/15 bg-white/40 p-6 flex flex-col gap-4";
  const h2 = "font-display text-xl font-500 text-oj-forest";

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-3xl font-500 text-oj-forest">Brand Settings</h1>
        <p className="mt-1 font-body text-sm font-300 text-oj-ink/70">
          Configure brand messaging, taglines, brand values, and transactional email identity.
        </p>
      </div>

      <section className={section} aria-label="Brand identity">
        <h2 className={h2}>Brand Identity &amp; Tagline</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <AField label="Brand Tagline">
            <AInput value={doc.tagline ?? ""} onChange={(e) => set({ tagline: e.target.value })} placeholder="Pure Ayurvedic Hair Care" />
          </AField>
          <AField label="Primary Brand Voice / Mission">
            <AInput
              value={doc.brandFacts?.mission ?? "Handcrafted Ayurvedic rituals for hair health"}
              onChange={(e) => set({ brandFacts: { ...doc.brandFacts, mission: e.target.value } })}
            />
          </AField>
        </div>
      </section>

      <section className={section} aria-label="Brand Pillars">
        <h2 className={h2}>Brand Pillars &amp; Facts</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <AField label="Pillar 1">
            <AInput
              value={doc.brandFacts?.pillar1 ?? "100% Authentic Ayurvedic Formulas"}
              onChange={(e) => set({ brandFacts: { ...doc.brandFacts, pillar1: e.target.value } })}
            />
          </AField>
          <AField label="Pillar 2">
            <AInput
              value={doc.brandFacts?.pillar2 ?? "Sustainably Sourced Botanical Herbs"}
              onChange={(e) => set({ brandFacts: { ...doc.brandFacts, pillar2: e.target.value } })}
            />
          </AField>
          <AField label="Pillar 3">
            <AInput
              value={doc.brandFacts?.pillar3 ?? "Cruelty-Free & Dermatologically Tested"}
              onChange={(e) => set({ brandFacts: { ...doc.brandFacts, pillar3: e.target.value } })}
            />
          </AField>
        </div>
      </section>

      <section className={section} aria-label="Transactional email voice">
        <h2 className={h2}>Transactional Email Voice</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <AField label="From Name">
            <AInput value={doc.email?.fromName ?? ""} onChange={(e) => set({ email: { ...doc.email, fromName: e.target.value } })} placeholder="OJAS — Ayurvedic Atelier" />
          </AField>
          <AField label="Order Confirmation Intro Line">
            <AInput value={doc.email?.confirmationIntro ?? ""} onChange={(e) => set({ email: { ...doc.email, confirmationIntro: e.target.value } })} placeholder="Your ritual is confirmed." />
          </AField>
        </div>
      </section>

      <div>
        <AButton onClick={() => void save()} disabled={saving}>
          {saving ? "Saving…" : "Save Brand Settings"}
        </AButton>
      </div>
    </div>
  );
}
