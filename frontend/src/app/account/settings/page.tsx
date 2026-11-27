"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { signOut } from "next-auth/react";
import { useToast } from "@/components/ui/ToastProvider";
import { formatPaise } from "@/lib/money";

interface AddressItem {
  fullName: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault?: boolean;
}

interface NotificationPrefs {
  orderUpdates: boolean;
  promotionalEmails: boolean;
  smsNotifications: boolean;
  newsletter: boolean;
}

export default function AccountSettingsPage() {
  const { toast } = useToast();
  const avatarInputRef = useRef<HTMLInputElement>(null);

  const [loading, setLoading] = useState(true);

  // 1. Personal Information State
  const [profile, setProfile] = useState({
    name: "",
    email: "",
    phone: "",
    image: "",
    birthday: "",
    gender: "",
  });
  const [savingProfile, setSavingProfile] = useState(false);

  // 2. Password & Security State
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [savingPassword, setSavingPassword] = useState(false);

  // 3. Saved Addresses State
  const [addresses, setAddresses] = useState<AddressItem[]>([]);
  const [isAddressModalOpen, setIsAddressModalOpen] = useState(false);
  const [editingAddressIndex, setEditingAddressIndex] = useState<number | null>(null);
  const [addressForm, setAddressForm] = useState<AddressItem>({
    fullName: "",
    phone: "",
    line1: "",
    line2: "",
    city: "",
    state: "",
    postalCode: "",
    country: "IN",
    isDefault: false,
  });
  const [savingAddress, setSavingAddress] = useState(false);

  // 4. Notification Preferences State
  const [notifications, setNotifications] = useState<NotificationPrefs>({
    orderUpdates: true,
    promotionalEmails: true,
    smsNotifications: true,
    newsletter: true,
  });
  const [savingNotifications, setSavingNotifications] = useState(false);

  // 5. Delete Account Modal
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  // Load Data on Page Mount
  const loadSettings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/account/settings");
      if (res.ok) {
        const data = await res.json();
        if (data.profile) setProfile(data.profile);
        if (data.notificationPreferences) setNotifications(data.notificationPreferences);
        if (data.addresses) setAddresses(data.addresses);
      }
    } catch {
      toast("Failed to load settings. Please refresh.", "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  // Handle Profile Picture Upload (< 5MB limit check)
  function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowed = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    if (!allowed.includes(file.type)) {
      toast("Please upload a JPG, PNG, or WEBP image.", "error");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast("Profile photo size exceeds 5MB limit.", "error");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result as string;
      setProfile((prev) => ({ ...prev, image: base64 }));
      toast("Profile picture attached. Click 'Save Profile' to apply changes.");
    };
    reader.readAsDataURL(file);
  }

  // 1. Save Personal Information
  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!profile.name.trim()) {
      toast("Full Name is required.", "error");
      return;
    }
    if (!profile.email.trim()) {
      toast("Email Address is required.", "error");
      return;
    }

    setSavingProfile(true);
    try {
      const res = await fetch("/api/account/settings/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profile),
      });
      const data = await res.json();
      setSavingProfile(false);

      if (!res.ok) {
        toast(data.error?.message || "Could not update profile.", "error");
        return;
      }

      toast("Personal information updated successfully.");
      if (data.profile) setProfile(data.profile);
    } catch {
      setSavingProfile(false);
      toast("An error occurred while saving profile.", "error");
    }
  }

  // 2. Save Password Change
  async function handleSavePassword(e: React.FormEvent) {
    e.preventDefault();
    if (!passwordForm.currentPassword) {
      toast("Please enter your current password.", "error");
      return;
    }
    if (passwordForm.newPassword.length < 8) {
      toast("New password must be at least 8 characters long.", "error");
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast("New password and confirmation do not match.", "error");
      return;
    }

    setSavingPassword(true);
    try {
      const res = await fetch("/api/account/settings/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(passwordForm),
      });
      const data = await res.json();
      setSavingPassword(false);

      if (!res.ok) {
        toast(data.error?.message || "Could not update password.", "error");
        return;
      }

      toast("Password changed successfully. Your credentials have been updated.");
      setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch {
      setSavingPassword(false);
      toast("An error occurred while updating password.", "error");
    }
  }

  // 3. Address Management Functions
  function openAddAddressModal() {
    setEditingAddressIndex(null);
    setAddressForm({
      fullName: profile.name || "",
      phone: profile.phone || "",
      line1: "",
      line2: "",
      city: "",
      state: "",
      postalCode: "",
      country: "IN",
      isDefault: addresses.length === 0,
    });
    setIsAddressModalOpen(true);
  }

  function openEditAddressModal(index: number) {
    const addr = addresses[index];
    if (!addr) return;
    setEditingAddressIndex(index);
    setAddressForm({ ...addr });
    setIsAddressModalOpen(true);
  }

  async function handleSaveAddress(e: React.FormEvent) {
    e.preventDefault();
    if (!addressForm.fullName.trim()) {
      toast("Full Name is required for delivery.", "error");
      return;
    }
    if (!addressForm.phone.trim()) {
      toast("Mobile Number is required for delivery updates.", "error");
      return;
    }
    if (!addressForm.line1.trim() || !addressForm.city.trim() || !addressForm.state.trim() || !addressForm.postalCode.trim()) {
      toast("Please complete all required address fields.", "error");
      return;
    }

    setSavingAddress(true);
    try {
      const payload = {
        action: editingAddressIndex !== null ? "edit" : "add",
        index: editingAddressIndex !== null ? editingAddressIndex : undefined,
        address: addressForm,
      };

      const res = await fetch("/api/account/settings/addresses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      setSavingAddress(false);

      if (!res.ok) {
        toast(data.error?.message || "Could not save address.", "error");
        return;
      }

      toast(editingAddressIndex !== null ? "Address updated successfully." : "New address added.");
      if (data.addresses) setAddresses(data.addresses);
      setIsAddressModalOpen(false);
    } catch {
      setSavingAddress(false);
      toast("Failed to save address.", "error");
    }
  }

  async function handleDeleteAddress(index: number) {
    if (!confirm("Are you sure you want to delete this address?")) return;
    try {
      const res = await fetch("/api/account/settings/addresses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete", index }),
      });
      const data = await res.json();
      if (res.ok && data.addresses) {
        toast("Address removed.");
        setAddresses(data.addresses);
      }
    } catch {
      toast("Failed to delete address.", "error");
    }
  }

  async function handleSetDefaultAddress(index: number) {
    try {
      const res = await fetch("/api/account/settings/addresses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "set_default", index }),
      });
      const data = await res.json();
      if (res.ok && data.addresses) {
        toast("Default delivery address updated.");
        setAddresses(data.addresses);
      }
    } catch {
      toast("Failed to set default address.", "error");
    }
  }

  // 4. Save Notification Preferences
  async function handleSaveNotifications(e: React.FormEvent) {
    e.preventDefault();
    setSavingNotifications(true);
    try {
      const res = await fetch("/api/account/settings/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(notifications),
      });
      const data = await res.json();
      setSavingNotifications(false);

      if (!res.ok) {
        toast(data.error?.message || "Could not update notification preferences.", "error");
        return;
      }

      toast("Notification preferences saved successfully.");
      if (data.notificationPreferences) setNotifications(data.notificationPreferences);
    } catch {
      setSavingNotifications(false);
      toast("Failed to update notification preferences.", "error");
    }
  }

  // 5. Delete Account Handler
  async function handleDeleteAccount() {
    setDeletingAccount(true);
    try {
      const res = await fetch("/api/account/settings/delete-account", {
        method: "POST",
      });
      setDeletingAccount(false);
      if (res.ok) {
        toast("Your account has been deleted.");
        await signOut({ callbackUrl: "/" });
      } else {
        const data = await res.json();
        toast(data.error?.message || "Could not delete account.", "error");
      }
    } catch {
      setDeletingAccount(false);
      toast("An error occurred during account deletion.", "error");
    }
  }

  const sectionClass = "rounded-[2px] border border-oj-taupe/40 bg-white p-6 sm:p-10 flex flex-col gap-7";
  const labelClass = "mb-2 block font-body text-[10.5px] font-600 uppercase tracking-[0.24em] text-oj-muted";
  const inputClass = "w-full rounded-[2px] border border-oj-taupe/60 bg-white px-4 py-3.5 font-body text-sm text-oj-ink outline-none transition-[border-color,box-shadow] duration-300 hover:border-oj-taupe focus:border-oj-gold focus:shadow-[0_0_0_3px_rgba(182,154,104,0.15)]";

  return (
    <main className="min-h-screen bg-oj-cream px-5 py-16 sm:px-8 lg:py-24">
      <div className="mx-auto flex max-w-4xl flex-col gap-10">
        <header>
          <p className="font-body text-[10.5px] font-600 uppercase tracking-[0.42em] text-oj-gold-text">
            Your account
          </p>
          <h1 className="mt-3 font-display text-[clamp(34px,4.5vw,52px)] font-400 leading-[1.05] text-oj-forest">Account Settings</h1>
          <p className="mt-1 font-body text-sm font-300 text-oj-muted">
            Manage your personal profile, security credentials, saved delivery addresses, and communication preferences.
          </p>
          <Link
            href="/account"
            className="mt-3 inline-block font-body text-[11px] font-600 uppercase tracking-[0.18em] text-oj-muted oj-link transition-colors hover:text-oj-gold-text"
          >
            ← Back to account
          </Link>
        </header>

        {loading ? (
          <p className="py-12 text-center font-body text-sm text-oj-muted">Loading account settings…</p>
        ) : (
          <div className="flex flex-col gap-8">
            {/* ── SECTION 1: Personal Information & Profile Photo ──────────────── */}
            <section aria-label="Personal Information" className={sectionClass}>
              <h2 className="font-display text-[26px] font-400 leading-tight text-oj-forest border-b border-oj-taupe/40 pb-4">
                1 · Personal Information &amp; Profile Photo
              </h2>

              <form onSubmit={handleSaveProfile} className="flex flex-col gap-6">
                {/* Profile Photo Controls */}
                <div className="flex flex-wrap items-center gap-5 border-b border-oj-taupe/40 pb-6">
                  {profile.image ? (
                    <div
                      className="h-20 w-20 rounded-full border border-oj-gold bg-cover bg-center shrink-0"
                      style={{ backgroundImage: `url('${profile.image}')` }}
                    />
                  ) : (
                    <div className="flex h-20 w-20 items-center justify-center rounded-full border border-oj-taupe/40 bg-oj-sand/60 font-display text-2xl font-500 text-oj-forest shrink-0">
                      {profile.name ? profile.name.charAt(0).toUpperCase() : "🌿"}
                    </div>
                  )}

                  <div className="flex flex-col gap-2">
                    <input
                      ref={avatarInputRef}
                      type="file"
                      accept="image/jpeg,image/jpg,image/png,image/webp"
                      className="hidden"
                      onChange={handleAvatarUpload}
                    />
                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={() => avatarInputRef.current?.click()}
                        className="rounded-[2px] border border-oj-forest/25 px-4 py-2 font-body text-[11px] font-600 uppercase tracking-[0.18em] text-oj-forest duration-300 hover:border-oj-forest hover:bg-oj-forest hover:text-oj-cream transition-colors"
                      >
                        {profile.image ? "Change Photo" : "Upload Profile Photo"}
                      </button>
                      {profile.image ? (
                        <button
                          type="button"
                          onClick={() => setProfile((prev) => ({ ...prev, image: "" }))}
                          className="border border-red-300 px-4 py-2 font-body text-[11px] font-600 uppercase tracking-[0.18em] text-red-700 hover:bg-red-50 transition-colors"
                        >
                          Remove Photo
                        </button>
                      ) : null}
                    </div>
                    <p className="font-body text-xs text-oj-muted">
                      Upload JPG, PNG, or WEBP up to 5MB. Photo will appear across your account and Admin Panel.
                    </p>
                  </div>
                </div>

                {/* Form Fields */}
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="setting-name" className={labelClass}>Full Name *</label>
                    <input
                      id="setting-name"
                      type="text"
                      value={profile.name}
                      onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                      placeholder="Your full name"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="setting-email" className={labelClass}>Email Address *</label>
                    <input
                      id="setting-email"
                      type="email"
                      value={profile.email}
                      onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                      placeholder="your.email@example.com"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="setting-phone" className={labelClass}>Mobile Number</label>
                    <input
                      id="setting-phone"
                      type="tel"
                      value={profile.phone}
                      onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                      placeholder="10-digit mobile number"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="setting-birthday" className={labelClass}>Date of Birth (Optional)</label>
                    <input
                      id="setting-birthday"
                      type="date"
                      value={profile.birthday}
                      onChange={(e) => setProfile({ ...profile, birthday: e.target.value })}
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="setting-gender" className={labelClass}>Gender (Optional)</label>
                    <select
                      id="setting-gender"
                      value={profile.gender}
                      onChange={(e) => setProfile({ ...profile, gender: e.target.value })}
                      className={inputClass}
                    >
                      <option value="">Select Gender</option>
                      <option value="Female">Female</option>
                      <option value="Male">Male</option>
                      <option value="Non-binary">Non-binary</option>
                      <option value="Prefer not to say">Prefer not to say</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center justify-end pt-2">
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="oj-wipe rounded-[2px] border border-oj-forest bg-oj-forest font-body text-[11px] font-600 uppercase tracking-[0.26em] text-oj-cream px-7 py-3.5"
                  >
                    {savingProfile ? "Saving Profile…" : "Save Personal Information"}
                  </button>
                </div>
              </form>
            </section>

            {/* ── SECTION 2: Password & Security ───────────────────────────────── */}
            <section aria-label="Password & Security" className={sectionClass}>
              <h2 className="font-display text-[26px] font-400 leading-tight text-oj-forest border-b border-oj-taupe/40 pb-4">
                2 · Password &amp; Security
              </h2>

              <form onSubmit={handleSavePassword} className="flex flex-col gap-5">
                <div className="grid gap-5 sm:grid-cols-3">
                  <div>
                    <label htmlFor="setting-current-pass" className={labelClass}>Current Password *</label>
                    <input
                      id="setting-current-pass"
                      type="password"
                      value={passwordForm.currentPassword}
                      onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                      placeholder="••••••••"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="setting-new-pass" className={labelClass}>New Password *</label>
                    <input
                      id="setting-new-pass"
                      type="password"
                      value={passwordForm.newPassword}
                      onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                      placeholder="Min 8 characters"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="setting-confirm-pass" className={labelClass}>Confirm New Password *</label>
                    <input
                      id="setting-confirm-pass"
                      type="password"
                      value={passwordForm.confirmPassword}
                      onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                      placeholder="••••••••"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end pt-2">
                  <button
                    type="submit"
                    disabled={savingPassword}
                    className="oj-wipe rounded-[2px] border border-oj-forest bg-oj-forest font-body text-[11px] font-600 uppercase tracking-[0.26em] text-oj-cream px-7 py-3.5"
                  >
                    {savingPassword ? "Updating Password…" : "Update Password"}
                  </button>
                </div>
              </form>
            </section>

            {/* ── SECTION 3: Saved Addresses ───────────────────────────────────── */}
            <section aria-label="Saved Addresses" className={sectionClass}>
              <div className="flex items-center justify-between border-b border-oj-taupe/40 pb-3">
                <h2 className="font-display text-[26px] font-400 leading-tight text-oj-forest">
                  3 · Saved Delivery Addresses
                </h2>
                <button
                  type="button"
                  onClick={openAddAddressModal}
                  className="rounded-[2px] border border-oj-forest/25 px-4 py-2 font-body text-[11px] font-600 uppercase tracking-[0.18em] text-oj-forest duration-300 hover:border-oj-forest hover:bg-oj-forest hover:text-oj-cream transition-colors"
                >
                  + Add Address
                </button>
              </div>

              {addresses.length === 0 ? (
                <p className="py-4 text-xs font-300 text-oj-muted">
                  No delivery addresses saved yet. Click &ldquo;+ Add Address&rdquo; to store your shipping address.
                </p>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {addresses.map((addr, index) => (
                    <div key={index} className="rounded-[2px] border border-oj-taupe/40 bg-white p-5 flex flex-col justify-between gap-4 shadow-2xs">
                      <div>
                        <div className="flex items-center justify-between border-b border-oj-taupe/40 pb-2 mb-2">
                          <span className="font-body text-[10px] font-700 uppercase tracking-wider text-oj-forest">
                            {addr.isDefault ? "★ Default Address" : `Address #${index + 1}`}
                          </span>
                          {!addr.isDefault ? (
                            <button
                              type="button"
                              onClick={() => handleSetDefaultAddress(index)}
                              className="text-[10px] text-oj-gold-text hover:underline font-600 uppercase tracking-wider"
                            >
                              Make Default
                            </button>
                          ) : null}
                        </div>
                        <p className="font-body text-sm font-600 text-oj-forest">{addr.fullName}</p>
                        <p className="font-body text-xs text-oj-ink">{addr.line1}</p>
                        {addr.line2 ? <p className="font-body text-xs text-oj-ink">{addr.line2}</p> : null}
                        <p className="font-body text-xs text-oj-ink">{addr.city}, {addr.state} {addr.postalCode}</p>
                        <p className="font-body text-xs font-mono text-oj-muted mt-1">📱 {addr.phone}</p>
                      </div>

                      <div className="flex items-center gap-3 border-t border-oj-taupe/40 pt-2 font-body text-xs">
                        <button
                          type="button"
                          onClick={() => openEditAddressModal(index)}
                          className="text-oj-forest font-600 hover:underline"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteAddress(index)}
                          className="text-red-700 font-600 hover:underline"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* ── SECTION 4: Notification Preferences ──────────────────────────── */}
            <section aria-label="Notification Preferences" className={sectionClass}>
              <h2 className="font-display text-[26px] font-400 leading-tight text-oj-forest border-b border-oj-taupe/40 pb-4">
                4 · Notification &amp; Communication Preferences
              </h2>

              <form onSubmit={handleSaveNotifications} className="flex flex-col gap-4 font-body text-sm">
                <label className="flex items-center justify-between border-b border-oj-taupe/40 pb-3 cursor-pointer">
                  <div>
                    <p className="font-600 text-oj-forest">Order Status &amp; Tracking Updates</p>
                    <p className="text-xs text-oj-muted">Receive instant email and SMS notifications when orders are packed or shipped.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={notifications.orderUpdates}
                    onChange={(e) => setNotifications({ ...notifications, orderUpdates: e.target.checked })}
                    className="h-5 w-5 accent-oj-forest rounded-[2px] cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between border-b border-oj-taupe/40 pb-3 cursor-pointer">
                  <div>
                    <p className="font-600 text-oj-forest">Promotional Offers &amp; Sales</p>
                    <p className="text-xs text-oj-muted">Receive exclusive promo codes, seasonal sales, and member gift vouchers.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={notifications.promotionalEmails}
                    onChange={(e) => setNotifications({ ...notifications, promotionalEmails: e.target.checked })}
                    className="h-5 w-5 accent-oj-forest rounded-[2px] cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between border-b border-oj-taupe/40 pb-3 cursor-pointer">
                  <div>
                    <p className="font-600 text-oj-forest">SMS Notifications</p>
                    <p className="text-xs text-oj-muted">Receive text messages for delivery confirmations and courier tracking links.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={notifications.smsNotifications}
                    onChange={(e) => setNotifications({ ...notifications, smsNotifications: e.target.checked })}
                    className="h-5 w-5 accent-oj-forest rounded-[2px] cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between border-b border-oj-taupe/40 pb-3 cursor-pointer">
                  <div>
                    <p className="font-600 text-oj-forest">Ayurvedic Journal &amp; Newsletter</p>
                    <p className="text-xs text-oj-muted">Receive monthly botanical haircare advice, ritual tips, and herbal knowledge.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={notifications.newsletter}
                    onChange={(e) => setNotifications({ ...notifications, newsletter: e.target.checked })}
                    className="h-5 w-5 accent-oj-forest rounded-[2px] cursor-pointer"
                  />
                </label>

                <div className="flex items-center justify-end pt-2">
                  <button
                    type="submit"
                    disabled={savingNotifications}
                    className="oj-wipe rounded-[2px] border border-oj-forest bg-oj-forest font-body text-[11px] font-600 uppercase tracking-[0.26em] text-oj-cream px-7 py-3.5"
                  >
                    {savingNotifications ? "Saving Preferences…" : "Save Notification Preferences"}
                  </button>
                </div>
              </form>
            </section>

            {/* ── SECTION 5: Privacy & Account Danger Zone ────────────────────── */}
            <section aria-label="Privacy & Account Security" className={`${sectionClass} border-red-200`}>
              <h2 className="font-display text-2xl font-500 text-red-900 border-b border-red-200 pb-3">
                5 · Privacy &amp; Account Actions
              </h2>

              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 font-body text-sm">
                <div>
                  <p className="font-600 text-oj-forest">Sign Out from All Devices</p>
                  <p className="text-xs text-oj-muted">Clear active sessions across all browsers and devices.</p>
                </div>
                <button
                  type="button"
                  onClick={() => void signOut({ callbackUrl: "/" })}
                  className="border border-oj-taupe/60 px-4 py-2 font-body text-[11px] font-600 uppercase tracking-[0.18em] text-oj-forest hover:border-oj-gold transition-colors"
                >
                  Sign Out
                </button>
              </div>

              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 font-body text-sm border-t border-red-200 pt-4">
                <div>
                  <p className="font-600 text-red-900">Delete Account</p>
                  <p className="text-xs text-red-700/80">Permanently delete your account, saved addresses, and profile data.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsDeleteModalOpen(true)}
                  className="border border-red-600 bg-red-600 px-4 py-2 font-body text-[11px] font-600 uppercase tracking-[0.18em] text-white hover:bg-red-700 transition-colors"
                >
                  Delete Account
                </button>
              </div>
            </section>
          </div>
        )}
      </div>

      {/* Add/Edit Address Modal */}
      {isAddressModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-oj-forest-deep/40 backdrop-blur-[3px] p-4 overflow-y-auto">
          <div className="relative w-full max-w-lg rounded-[2px] border border-oj-taupe/40 bg-white p-8 shadow-[0_40px_80px_-40px_rgba(35,29,23,0.5)] flex flex-col gap-5 text-left font-body">
            <div className="flex items-center justify-between border-b border-oj-taupe/40 pb-3">
              <h3 className="font-display text-[22px] font-400 leading-snug text-oj-forest">
                {editingAddressIndex !== null ? "Edit Address" : "Add New Delivery Address"}
              </h3>
              <button
                type="button"
                onClick={() => setIsAddressModalOpen(false)}
                className="text-xl text-oj-forest/60 hover:text-oj-forest"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveAddress} className="flex flex-col gap-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>Full Name *</label>
                  <input
                    type="text"
                    value={addressForm.fullName}
                    onChange={(e) => setAddressForm({ ...addressForm, fullName: e.target.value })}
                    placeholder="Recipient's full name"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Mobile Number *</label>
                  <input
                    type="tel"
                    value={addressForm.phone}
                    onChange={(e) => setAddressForm({ ...addressForm, phone: e.target.value })}
                    placeholder="10-digit mobile"
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className={labelClass}>Address Line 1 *</label>
                <input
                  type="text"
                  value={addressForm.line1}
                  onChange={(e) => setAddressForm({ ...addressForm, line1: e.target.value })}
                  placeholder="House number, flat, street name"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Address Line 2 (Optional)</label>
                <input
                  type="text"
                  value={addressForm.line2 ?? ""}
                  onChange={(e) => setAddressForm({ ...addressForm, line2: e.target.value })}
                  placeholder="Apartment, landmark, area"
                  className={inputClass}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className={labelClass}>City *</label>
                  <input
                    type="text"
                    value={addressForm.city}
                    onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })}
                    placeholder="City"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>State *</label>
                  <input
                    type="text"
                    value={addressForm.state}
                    onChange={(e) => setAddressForm({ ...addressForm, state: e.target.value })}
                    placeholder="State"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>PIN Code *</label>
                  <input
                    type="text"
                    value={addressForm.postalCode}
                    onChange={(e) => setAddressForm({ ...addressForm, postalCode: e.target.value })}
                    placeholder="6-digit PIN"
                    className={inputClass}
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 cursor-pointer font-body text-xs text-oj-forest font-600 pt-1">
                <input
                  type="checkbox"
                  checked={addressForm.isDefault}
                  onChange={(e) => setAddressForm({ ...addressForm, isDefault: e.target.checked })}
                  className="rounded-[2px] border-oj-taupe/40"
                />
                Set as Default Shipping Address
              </label>

              <div className="flex items-center justify-end gap-3 border-t border-oj-taupe/40 pt-4">
                <button
                  type="button"
                  onClick={() => setIsAddressModalOpen(false)}
                  className="px-4 py-2 text-xs font-600 uppercase tracking-wider text-oj-muted hover:text-oj-forest"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingAddress}
                  className="oj-wipe rounded-[2px] border border-oj-forest bg-oj-forest px-6 py-2.5 font-body text-[10.5px] font-600 uppercase tracking-[0.24em] text-oj-cream"
                >
                  {savingAddress ? "Saving…" : "Save Address"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Delete Account Confirmation Modal */}
      {isDeleteModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-oj-forest-deep/40 backdrop-blur-[3px] p-4">
          <div className="relative w-full max-w-md border border-red-300 bg-white p-8 shadow-[0_40px_80px_-40px_rgba(35,29,23,0.5)] flex flex-col gap-4 text-left font-body">
            <h3 className="font-display text-2xl font-500 text-red-900">Confirm Account Deletion</h3>
            <p className="text-xs text-oj-ink leading-relaxed">
              Are you sure you want to delete your account? This action is permanent and cannot be undone. All your saved addresses, loyalty points, and profile settings will be deleted.
            </p>
            <div className="flex items-center justify-end gap-3 border-t border-red-100 pt-4">
              <button
                type="button"
                onClick={() => setIsDeleteModalOpen(false)}
                className="px-4 py-2 text-xs font-600 uppercase tracking-wider text-oj-muted hover:text-oj-forest"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingAccount}
                onClick={handleDeleteAccount}
                className="border border-red-600 bg-red-600 px-5 py-2 text-xs font-600 uppercase tracking-wider text-white hover:bg-red-700 transition-colors"
              >
                {deletingAccount ? "Deleting…" : "Yes, Delete My Account"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
