"use client";

import { useEffect, useState } from "react";
import { AButton, AField, AInput, useAdminApi } from "@/components/admin/kit";
import { useToast } from "@/components/ui/ToastProvider";

interface Me {
  name: string;
  email: string;
  phone?: string;
  role: string;
  createdAt: string;
}

/** Self-service account settings — logged-in admin's own name, phone and password. */
export default function ProfileAdminPage() {
  const api = useAdminApi();
  const { toast } = useToast();
  const [me, setMe] = useState<Me | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    void (async () => {
      const data = await api<{ item: Me }>("/api/admin/profile");
      if (data) {
        setMe(data.item);
        setName(data.item.name);
        setPhone(data.item.phone ?? "");
      }
    })();
  }, [api]);

  async function saveProfile() {
    setSavingProfile(true);
    const res = await api<{ item: Me }>("/api/admin/profile", {
      method: "PATCH",
      body: JSON.stringify({ name, phone }),
    });
    setSavingProfile(false);
    if (res) {
      toast("Profile updated.");
      setMe((m) => (m ? { ...m, name: res.item.name, phone: res.item.phone } : m));
    }
  }

  async function savePassword() {
    if (newPassword !== confirmPassword) {
      toast("New passwords don't match.", "error");
      return;
    }
    setSavingPassword(true);
    const res = await api<{ item: Me }>("/api/admin/profile", {
      method: "PATCH",
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    setSavingPassword(false);
    if (res) {
      toast("Password changed.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    }
  }

  if (!me) return <p className="font-body text-sm text-oj-ink/75" aria-busy="true">Loading…</p>;

  return (
    <div className="flex max-w-2xl flex-col gap-8">
      <div>
        <h1 className="font-display text-3xl font-500 text-oj-forest">Profile</h1>
        <p className="mt-1 font-body text-sm font-300 text-oj-ink/70">
          Your own account — for other admins&apos; roles and access, see Users &amp; Access → Admin Users.
        </p>
      </div>

      <section className="border border-oj-forest/15 bg-white/40 p-6">
        <h2 className="mb-4 font-display text-xl font-500 text-oj-forest">Account details</h2>
        <div className="flex flex-col gap-4">
          <AField label="Name">
            <AInput value={name} onChange={(e) => setName(e.target.value)} />
          </AField>
          <AField label="Email" hint="Contact an owner to change your sign-in email.">
            <AInput value={me.email} disabled />
          </AField>
          <AField label="Phone">
            <AInput value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Optional" />
          </AField>
          <AField label="Role">
            <AInput value={me.role.charAt(0).toUpperCase() + me.role.slice(1)} disabled />
          </AField>
          <div>
            <AButton onClick={() => void saveProfile()} disabled={savingProfile || !name.trim()}>
              {savingProfile ? "Saving…" : "Save changes"}
            </AButton>
          </div>
        </div>
      </section>

      <section className="border border-oj-forest/15 bg-white/40 p-6">
        <h2 className="mb-4 font-display text-xl font-500 text-oj-forest">Change password</h2>
        <div className="flex flex-col gap-4">
          <AField label="Current password">
            <AInput type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
          </AField>
          <AField label="New password" hint="At least 8 characters.">
            <AInput type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
          </AField>
          <AField label="Confirm new password">
            <AInput type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
          </AField>
          <div>
            <AButton
              onClick={() => void savePassword()}
              disabled={savingPassword || !currentPassword || newPassword.length < 8 || newPassword !== confirmPassword}
            >
              {savingPassword ? "Saving…" : "Update password"}
            </AButton>
          </div>
        </div>
      </section>
    </div>
  );
}
