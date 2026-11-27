"use client";

import { useState } from "react";
import Link from "next/link";
import { AButton, AField, AInput, AToggle } from "@/components/admin/kit";
import { useToast } from "@/components/ui/ToastProvider";

export default function NotificationSettingsPage() {
  const { toast } = useToast();
  const [prefs, setPrefs] = useState({
    newOrders: true,
    lowStock: true,
    outOfStock: true,
    newReviews: false,
    supportTickets: true,
    dailyDigest: true,
    recipientEmail: "admin@ojas.in",
  });
  const [saving, setSaving] = useState(false);

  function savePrefs() {
    setSaving(true);
    setTimeout(() => {
      setSaving(false);
      toast("Notification preferences saved successfully.");
    }, 400);
  }

  const section = "border border-oj-forest/15 bg-white/40 p-6 flex flex-col gap-4";
  const h2 = "font-display text-xl font-500 text-oj-forest";

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-3xl font-500 text-oj-forest">Notification Settings</h1>
        <p className="mt-1 font-body text-sm font-300 text-oj-ink/70">
          Configure real-time email alerts, stock threshold warnings, and team notification preferences.
        </p>
      </div>

      <section className={section} aria-label="Email Notification Triggers">
        <h2 className={h2}>Admin Notification Alerts</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <AToggle
            label="New Order Placed Alert"
            checked={prefs.newOrders}
            onChange={(v) => setPrefs({ ...prefs, newOrders: v })}
          />
          <AToggle
            label="Low Stock Warning Alert (< 10 units)"
            checked={prefs.lowStock}
            onChange={(v) => setPrefs({ ...prefs, lowStock: v })}
          />
          <AToggle
            label="Out of Stock Emergency Alert"
            checked={prefs.outOfStock}
            onChange={(v) => setPrefs({ ...prefs, outOfStock: v })}
          />
          <AToggle
            label="New Customer Review Submitted"
            checked={prefs.newReviews}
            onChange={(v) => setPrefs({ ...prefs, newReviews: v })}
          />
          <AToggle
            label="New Support Ticket Created"
            checked={prefs.supportTickets}
            onChange={(v) => setPrefs({ ...prefs, supportTickets: v })}
          />
          <AToggle
            label="Daily Executive Summary Email"
            checked={prefs.dailyDigest}
            onChange={(v) => setPrefs({ ...prefs, dailyDigest: v })}
          />
        </div>
      </section>

      <section className={section} aria-label="Alert Recipient Configuration">
        <h2 className={h2}>Notification Recipient Email</h2>
        <div className="max-w-md">
          <AField label="Notification Recipient Email Address">
            <AInput
              value={prefs.recipientEmail}
              onChange={(e) => setPrefs({ ...prefs, recipientEmail: e.target.value })}
            />
          </AField>
        </div>
      </section>

      <div className="flex items-center gap-4">
        <AButton onClick={savePrefs} disabled={saving}>
          {saving ? "Saving…" : "Save Notification Preferences"}
        </AButton>
        <Link
          href="/admin/notifications"
          className="font-body text-sm text-oj-forest underline-offset-4 hover:text-oj-gold hover:underline"
        >
          View live system notifications →
        </Link>
      </div>
    </div>
  );
}
