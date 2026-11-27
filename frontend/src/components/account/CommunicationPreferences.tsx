"use client";

import { useCallback, useEffect, useState } from "react";
import { useToast } from "@/components/ui/ToastProvider";

interface NotificationPrefs {
  promotionalEmails: boolean;
  productLaunchEmails: boolean;
  offersEmails: boolean;
  tipsEmails: boolean;
  orderUpdates: boolean;
  smsNotifications: boolean;
}

export function CommunicationPreferences() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [marketingOptIn, setMarketingOptIn] = useState(true);
  const [prefs, setPrefs] = useState<NotificationPrefs>({
    promotionalEmails: true,
    productLaunchEmails: true,
    offersEmails: true,
    tipsEmails: true,
    orderUpdates: true,
    smsNotifications: true,
  });

  const loadPreferences = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/account/communication-preferences");
      if (res.ok) {
        const data = await res.json();
        if (data.preferences) setPrefs(data.preferences);
        if (data.marketingOptIn !== undefined) setMarketingOptIn(data.marketingOptIn);
      }
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPreferences();
  }, [loadPreferences]);

  const handleToggle = async (key: keyof NotificationPrefs, value: boolean) => {
    const updated = { ...prefs, [key]: value };
    setPrefs(updated);
    setSaving(true);
    try {
      const res = await fetch("/api/account/communication-preferences", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updated),
      });
      if (res.ok) {
        toast("Communication preferences saved.");
      }
    } catch {
      toast("Failed to save preferences.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleUnsubscribeAll = async () => {
    if (!confirm("Are you sure you want to unsubscribe from all marketing communications?")) return;
    setSaving(true);
    try {
      const res = await fetch("/api/account/communication-preferences", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          marketingOptIn: false,
          promotionalEmails: false,
          productLaunchEmails: false,
          offersEmails: false,
          tipsEmails: false,
        }),
      });
      if (res.ok) {
        setMarketingOptIn(false);
        setPrefs((prev) => ({
          ...prev,
          promotionalEmails: false,
          productLaunchEmails: false,
          offersEmails: false,
          tipsEmails: false,
        }));
        toast("You have been unsubscribed from promotional communications.");
      }
    } catch {
      toast("Failed to unsubscribe.", "error");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-[2px] border border-oj-taupe/40 bg-white p-6 font-body text-sm text-oj-muted">
        Loading communication preferences…
      </div>
    );
  }

  return (
    <div className="rounded-[2px] border border-oj-taupe/40 bg-white p-6 flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-oj-taupe/40 pb-4">
        <div>
          <h2 className="font-display text-[22px] font-400 leading-snug text-oj-forest">Communication & Notification Preferences</h2>
          <p className="mt-0.5 font-body text-xs text-oj-muted">
            Control how OJAS communicates with you regarding ritual offers, product launches, and order updates.
          </p>
        </div>
        <button
          type="button"
          disabled={saving}
          onClick={handleUnsubscribeAll}
          className="border border-red-900/30 px-3 py-1.5 font-body text-[11px] font-600 uppercase tracking-wider text-red-900 hover:bg-red-50"
        >
          Unsubscribe All
        </button>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        {/* Email Preferences */}
        <div className="flex flex-col gap-3">
          <h3 className="font-body text-[11px] font-700 uppercase tracking-[0.18em] text-oj-forest">
            Email Marketing
          </h3>

          {[
            {
              key: "promotionalEmails",
              label: "Receive Promotional Emails",
              desc: "Exclusive discounts, flash sales & seasonal offers",
            },
            {
              key: "productLaunchEmails",
              label: "Receive Product Launch Emails",
              desc: "First access to new Ayurvedic formulations",
            },
            {
              key: "offersEmails",
              label: "Receive Special Offers",
              desc: "Personalized perks based on your hair concerns",
            },
            {
              key: "tipsEmails",
              label: "Receive Hair Care Tips",
              desc: "Weekly botanical ritual guides & scalp care secrets",
            },
          ].map((item) => (
            <label key={item.key} className="flex items-start gap-3 cursor-pointer p-2.5 rounded-[2px] transition-colors hover:bg-oj-pearl">
              <input
                type="checkbox"
                checked={prefs[item.key as keyof NotificationPrefs]}
                onChange={(e) => handleToggle(item.key as keyof NotificationPrefs, e.target.checked)}
                className="mt-1 h-4 w-4 accent-oj-forest"
              />
              <div>
                <p className="font-body text-sm font-600 text-oj-forest">{item.label}</p>
                <p className="font-body text-xs text-oj-muted">{item.desc}</p>
              </div>
            </label>
          ))}
        </div>

        {/* Order & Push Preferences */}
        <div className="flex flex-col gap-3">
          <h3 className="font-body text-[11px] font-700 uppercase tracking-[0.18em] text-oj-forest">
            Push & Order Updates
          </h3>

          {[
            {
              key: "orderUpdates",
              label: "Receive Order Updates",
              desc: "Real-time shipping notifications & tracking alerts",
            },
            {
              key: "smsNotifications",
              label: "Receive SMS Notifications",
              desc: "Text updates for delivery dispatch & payment confirmations",
            },
          ].map((item) => (
            <label key={item.key} className="flex items-start gap-3 cursor-pointer p-2.5 rounded-[2px] transition-colors hover:bg-oj-pearl">
              <input
                type="checkbox"
                checked={prefs[item.key as keyof NotificationPrefs]}
                onChange={(e) => handleToggle(item.key as keyof NotificationPrefs, e.target.checked)}
                className="mt-1 h-4 w-4 accent-oj-forest"
              />
              <div>
                <p className="font-body text-sm font-600 text-oj-forest">{item.label}</p>
                <p className="font-body text-xs text-oj-muted">{item.desc}</p>
              </div>
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}
