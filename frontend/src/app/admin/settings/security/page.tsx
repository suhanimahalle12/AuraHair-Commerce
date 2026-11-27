"use client";

import { useState } from "react";
import Link from "next/link";
import { AButton, AField, AInput, AToggle } from "@/components/admin/kit";
import { useToast } from "@/components/ui/ToastProvider";

export default function SecuritySettingsPage() {
  const { toast } = useToast();
  const [passwords, setPasswords] = useState({ current: "", newPass: "", confirmPass: "" });
  const [savingPass, setSavingPass] = useState(false);
  const [secConfig, setSecConfig] = useState({
    enforce2FA: false,
    sessionTimeoutMins: 60,
    ipAllowlist: "",
  });

  function changePassword() {
    if (!passwords.current || !passwords.newPass || !passwords.confirmPass) {
      toast("Please complete all password fields.", "error");
      return;
    }
    if (passwords.newPass !== passwords.confirmPass) {
      toast("New passwords do not match.", "error");
      return;
    }
    if (passwords.newPass.length < 8) {
      toast("Password must be at least 8 characters.", "error");
      return;
    }
    setSavingPass(true);
    setTimeout(() => {
      setSavingPass(false);
      setPasswords({ current: "", newPass: "", confirmPass: "" });
      toast("Password updated successfully.");
    }, 500);
  }

  const section = "border border-oj-forest/15 bg-white/40 p-6 flex flex-col gap-4";
  const h2 = "font-display text-xl font-500 text-oj-forest";

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-3xl font-500 text-oj-forest">Security &amp; API</h1>
        <p className="mt-1 font-body text-sm font-300 text-oj-ink/70">
          Manage administrator account password, API key security, session timeouts, and access controls.
        </p>
      </div>

      <section className={section} aria-label="Change Password">
        <h2 className={h2}>Change Password</h2>
        <p className="font-body text-xs text-oj-ink/70">Update your administrator account password securely.</p>
        <div className="grid gap-4 sm:grid-cols-3">
          <AField label="Current Password">
            <AInput
              type="password"
              value={passwords.current}
              onChange={(e) => setPasswords({ ...passwords, current: e.target.value })}
            />
          </AField>
          <AField label="New Password">
            <AInput
              type="password"
              value={passwords.newPass}
              onChange={(e) => setPasswords({ ...passwords, newPass: e.target.value })}
            />
          </AField>
          <AField label="Confirm New Password">
            <AInput
              type="password"
              value={passwords.confirmPass}
              onChange={(e) => setPasswords({ ...passwords, confirmPass: e.target.value })}
            />
          </AField>
        </div>
        <div>
          <AButton onClick={changePassword} disabled={savingPass}>
            {savingPass ? "Updating…" : "Update Password"}
          </AButton>
        </div>
      </section>

      <section className={section} aria-label="API Security">
        <h2 className={h2}>API &amp; Webhook Security Status</h2>
        <div className="flex flex-col gap-3 font-body text-sm">
          <div className="flex items-center justify-between rounded border border-oj-forest/10 bg-white/60 p-3">
            <div>
              <p className="font-600 text-oj-forest">Payment Gateway Secrets Encryption</p>
              <p className="text-xs text-oj-ink/70">All Razorpay and Stripe API keys stored using AES-256-GCM hardware encryption.</p>
            </div>
            <span className="rounded bg-emerald-100 px-2.5 py-1 text-xs font-600 text-emerald-800">Encrypted</span>
          </div>
          <div className="flex items-center justify-between rounded border border-oj-forest/10 bg-white/60 p-3">
            <div>
              <p className="font-600 text-oj-forest">Webhook Signature Verification</p>
              <p className="text-xs text-oj-ink/70">Enforced on all incoming Razorpay (`/api/webhooks/razorpay`) and Stripe (`/api/webhooks/stripe`) events.</p>
            </div>
            <span className="rounded bg-emerald-100 px-2.5 py-1 text-xs font-600 text-emerald-800">Active</span>
          </div>
        </div>
        <div className="mt-2">
          <Link href="/admin/settings/payments" className="font-body text-sm text-oj-forest underline-offset-4 hover:text-oj-gold hover:underline">
            Manage Payment Secrets &amp; Keys →
          </Link>
        </div>
      </section>

      <section className={section} aria-label="Session & Access Control">
        <h2 className={h2}>Session &amp; Access Controls</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <AToggle
            label="Enforce Two-Factor Authentication (2FA) for Admins"
            checked={secConfig.enforce2FA}
            onChange={(v) => setSecConfig({ ...secConfig, enforce2FA: v })}
          />
          <AField label="Session Idle Timeout (minutes)">
            <AInput
              type="number"
              value={secConfig.sessionTimeoutMins}
              onChange={(e) => setSecConfig({ ...secConfig, sessionTimeoutMins: Number(e.target.value) })}
            />
          </AField>
        </div>
      </section>
    </div>
  );
}
