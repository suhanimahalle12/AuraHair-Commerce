"use client";

import { useCallback, useEffect, useState } from "react";
import { AButton, AField, AInput, AToggle, useAdminApi } from "@/components/admin/kit";
import { useToast } from "@/components/ui/ToastProvider";

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- settings document
type Doc = Record<string, any>;

export default function PaymentSettingsPage() {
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

  if (!doc) {
    return <p className="font-body text-sm text-oj-ink/75" aria-busy="true">Loading payment settings…</p>;
  }

  async function save() {
    setSaving(true);
    const payload: Doc = {
      ...doc,
      codEnabled: Boolean(doc!.codEnabled),
    };
    if (Object.values(secrets).some(Boolean)) {
      payload.paymentSecrets = secrets;
    }
    const res = await api<{ settings: Doc }>("/api/admin/settings", {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
    setSaving(false);
    if (res) {
      toast("Payment settings saved successfully.");
      setDoc(res.settings);
      setSecrets({});
    }
  }

  const keyStatus = doc.paymentKeyStatus ?? {};
  const section = "border border-oj-forest/15 bg-white/40 p-6 flex flex-col gap-4";
  const h2 = "font-display text-xl font-500 text-oj-forest";

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-3xl font-500 text-oj-forest">Payment Settings</h1>
        <p className="mt-1 font-body text-sm font-300 text-oj-ink/70">
          Manage checkout payment gateways, Cash on Delivery options, and encrypted API credentials.
        </p>
      </div>

      <section className={section} aria-label="Payment Options">
        <h2 className={h2}>Payment Options</h2>
        <div className="flex flex-col gap-3">
          <AToggle
            label="Enable Cash on Delivery (COD)"
            checked={Boolean(doc.codEnabled)}
            onChange={(v) => set({ codEnabled: v })}
          />
          <p className="font-body text-xs text-oj-ink/70">
            When enabled, customers can select Cash on Delivery during checkout.
          </p>
        </div>
      </section>

      <section className={section} aria-label="Payment Gateway Credentials">
        <h2 className={h2}>Payment Gateway Credentials</h2>
        <p className="font-body text-xs text-oj-ink/75">
          Credentials are encrypted at rest using AES-256-GCM encryption. Leave fields empty to maintain existing key configurations.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <AField label={`Razorpay Key ID ${keyStatus.razorpayKeyId ? `(configured: ${keyStatus.razorpayKeyId})` : "(not set)"}`}>
            <AInput
              value={secrets.razorpayKeyId ?? ""}
              onChange={(e) => setSecrets({ ...secrets, razorpayKeyId: e.target.value })}
              placeholder="rzp_live_…"
            />
          </AField>
          <AField label={`Razorpay Key Secret ${keyStatus.razorpayKeySecret ? "(configured ✓)" : "(not set)"}`}>
            <AInput
              type="password"
              value={secrets.razorpayKeySecret ?? ""}
              onChange={(e) => setSecrets({ ...secrets, razorpayKeySecret: e.target.value })}
              placeholder="••••••••••••••••"
            />
          </AField>
          <AField label={`Razorpay Webhook Secret ${keyStatus.razorpayWebhookSecret ? "(configured ✓)" : "(not set)"}`}>
            <AInput
              type="password"
              value={secrets.razorpayWebhookSecret ?? ""}
              onChange={(e) => setSecrets({ ...secrets, razorpayWebhookSecret: e.target.value })}
              placeholder="••••••••••••••••"
            />
          </AField>
          <AField label={`Stripe Secret Key ${keyStatus.stripeSecretKey ? "(configured ✓)" : "(not set)"}`}>
            <AInput
              type="password"
              value={secrets.stripeSecretKey ?? ""}
              onChange={(e) => setSecrets({ ...secrets, stripeSecretKey: e.target.value })}
              placeholder="sk_live_…"
            />
          </AField>
        </div>
      </section>

      <div>
        <AButton onClick={() => void save()} disabled={saving}>
          {saving ? "Saving…" : "Save Payment Settings"}
        </AButton>
      </div>
    </div>
  );
}
