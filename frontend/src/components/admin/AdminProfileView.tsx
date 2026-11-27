"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { signOut } from "next-auth/react";
import { AButton, AField, AInput, useAdminApi } from "@/components/admin/kit";
import { useToast } from "@/components/ui/ToastProvider";

interface AdminUser {
  id?: string;
  name: string;
  email: string;
  phone?: string;
  role: string;
  image?: string;
  active?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

interface AdminProfileViewProps {
  initialUser?: AdminUser;
}

export function AdminProfileView({ initialUser }: AdminProfileViewProps) {
  const api = useAdminApi();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [user, setUser] = useState<AdminUser | null>(initialUser ?? null);
  const [name, setName] = useState(initialUser?.name ?? "");
  const [email, setEmail] = useState(initialUser?.email ?? "");
  const [phone, setPhone] = useState(initialUser?.phone ?? "");
  const [avatar, setAvatar] = useState(initialUser?.image ?? "");
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Password fields
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  // Fetch admin profile details if not passed initially
  useEffect(() => {
    void (async () => {
      try {
        const data = await api<{ item: AdminUser }>("/api/admin/profile");
        if (data?.item) {
          setUser(data.item);
          setName(data.item.name);
          setEmail(data.item.email);
          setPhone(data.item.phone ?? "");
          setAvatar(data.item.image ?? "");
        }
      } catch (err: unknown) {
        toast((err as Error).message || "Failed to load admin profile.", "error");
      }
    })();
  }, [api, toast]);

  // Password criteria & strength evaluation
  const passwordCriteria = useMemo(() => {
    return {
      minLength: newPassword.length >= 8,
      hasUpper: /[A-Z]/.test(newPassword),
      hasLower: /[a-z]/.test(newPassword),
      hasNumber: /[0-9]/.test(newPassword),
      hasSpecial: /[^A-Za-z0-9]/.test(newPassword),
      passwordsMatch: Boolean(newPassword && newPassword === confirmPassword),
    };
  }, [newPassword, confirmPassword]);

  const passwordStrength = useMemo(() => {
    if (!newPassword) return { score: 0, label: "Empty", color: "bg-gray-200", text: "text-gray-500" };
    let score = 0;
    if (passwordCriteria.minLength) score += 1;
    if (passwordCriteria.hasUpper) score += 1;
    if (passwordCriteria.hasLower) score += 1;
    if (passwordCriteria.hasNumber) score += 1;
    if (passwordCriteria.hasSpecial) score += 1;

    if (score <= 2) return { score: 33, label: "Weak", color: "bg-red-500", text: "text-red-600" };
    if (score <= 4) return { score: 66, label: "Medium", color: "bg-amber-500", text: "text-amber-600" };
    return { score: 100, label: "Strong", color: "bg-emerald-600", text: "text-emerald-700" };
  }, [newPassword, passwordCriteria]);

  // Image Upload Handlers
  function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      toast("Invalid image format. Please select a JPG, PNG, or WEBP image.", "error");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast("Image size exceeds 5MB limit. Please select a smaller file.", "error");
      return;
    }

    setUploadingImage(true);
    const reader = new FileReader();
    reader.onload = async () => {
      const base64Url = reader.result as string;
      setAvatar(base64Url);

      try {
        const res = await api<{ item: AdminUser }>("/api/admin/profile", {
          method: "PATCH",
          body: JSON.stringify({ image: base64Url }),
        });
        if (res?.item) {
          toast("Profile picture updated successfully.");
          setUser((prev) => (prev ? { ...prev, image: res.item.image } : prev));
        }
      } catch (err: unknown) {
        toast((err as Error).message || "Failed to save profile picture.", "error");
      } finally {
        setUploadingImage(false);
      }
    };
    reader.readAsDataURL(file);
  }

  async function removeImage() {
    setUploadingImage(true);
    setAvatar("");
    try {
      const res = await api<{ item: AdminUser }>("/api/admin/profile", {
        method: "PATCH",
        body: JSON.stringify({ image: "" }),
      });
      if (res?.item) {
        toast("Profile picture removed.");
        setUser((prev) => (prev ? { ...prev, image: "" } : prev));
      }
    } catch (err: unknown) {
      toast((err as Error).message || "Failed to remove profile picture.", "error");
    } finally {
      setUploadingImage(false);
    }
  }

  // Save Profile Information
  async function saveProfile() {
    if (!name.trim()) {
      toast("Full Name is required.", "error");
      return;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      toast("Please enter a valid email address.", "error");
      return;
    }
    if (phone && !/^\+?[0-9\s\-()]{7,20}$/.test(phone)) {
      toast("Please enter a valid mobile number.", "error");
      return;
    }

    setSavingProfile(true);
    try {
      const res = await api<{ item: AdminUser }>("/api/admin/profile", {
        method: "PATCH",
        body: JSON.stringify({ name: name.trim(), email: email.trim(), phone: phone.trim() }),
      });
      if (res?.item) {
        toast("Admin profile information saved successfully.");
        setUser(res.item);
        setName(res.item.name);
        setEmail(res.item.email);
        setPhone(res.item.phone ?? "");
      }
    } catch (err: unknown) {
      toast((err as Error).message || "Failed to save profile changes.", "error");
    } finally {
      setSavingProfile(false);
    }
  }

  // Save Password
  async function savePassword() {
    if (!currentPassword) {
      toast("Current password is required to change password.", "error");
      return;
    }
    if (!passwordCriteria.minLength) {
      toast("New password must be at least 8 characters long.", "error");
      return;
    }
    if (!passwordCriteria.hasUpper) {
      toast("New password must contain at least one uppercase letter.", "error");
      return;
    }
    if (!passwordCriteria.hasLower) {
      toast("New password must contain at least one lowercase letter.", "error");
      return;
    }
    if (!passwordCriteria.hasNumber) {
      toast("New password must contain at least one number.", "error");
      return;
    }
    if (!passwordCriteria.hasSpecial) {
      toast("New password must contain at least one special character.", "error");
      return;
    }
    if (!passwordCriteria.passwordsMatch) {
      toast("New passwords do not match.", "error");
      return;
    }

    setSavingPassword(true);
    try {
      const res = await api<{ item: AdminUser }>("/api/admin/profile", {
        method: "PATCH",
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      if (res?.item) {
        toast("Password updated successfully!");
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      }
    } catch (err: unknown) {
      toast((err as Error).message || "Current password is incorrect or password update failed.", "error");
    } finally {
      setSavingPassword(false);
    }
  }

  const roleDisplay =
    user?.role === "admin"
      ? "Super Admin"
      : user?.role
      ? user.role.toUpperCase()
      : "ADMIN";

  const formattedLastLogin = user?.updatedAt
    ? new Date(user.updatedAt).toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "Recently active";

  return (
    <main className="min-h-screen bg-oj-cream px-6 py-12">
      <div className="mx-auto flex max-w-5xl flex-col gap-8">
        {/* Top Header Controls: Go to Admin Panel & Sign Out */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-oj-forest/15 pb-6">
          <div>
            <span className="font-body text-[11px] font-700 uppercase tracking-[0.35em] text-oj-gold">
              Admin Account
            </span>
            <h1 className="mt-1 font-display text-3xl font-500 text-oj-forest">
              Administrator Profile
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/admin"
              className="border border-oj-forest bg-oj-forest px-5 py-2.5 font-body text-[11px] font-600 uppercase tracking-[0.22em] text-oj-sand transition-colors hover:bg-oj-forest-deep shadow-xs"
            >
              Go to Admin Panel
            </Link>

            <button
              onClick={() => void signOut({ callbackUrl: "/account/login" })}
              className="border border-oj-forest/20 bg-white/70 px-4 py-2.5 font-body text-[11px] font-600 uppercase tracking-[0.18em] text-oj-forest transition-colors hover:bg-red-50 hover:text-red-700 hover:border-red-200"
            >
              Sign Out
            </button>
          </div>
        </header>

        {/* Header Profile Summary Card */}
        <section className="border border-oj-forest/15 bg-white/70 p-6 sm:p-8 flex flex-col sm:flex-row items-center sm:items-start gap-6 shadow-sm">
          <div className="relative group shrink-0">
            {avatar ? (
              <div
                className="h-24 w-24 rounded-full bg-cover bg-center border-2 border-oj-gold shadow-md"
                style={{ backgroundImage: `url('${avatar}')` }}
              />
            ) : (
              <div className="flex h-24 w-24 items-center justify-center rounded-full bg-oj-forest text-white font-display text-3xl font-600 border-2 border-oj-gold shadow-md">
                {(name || user?.name || "A").charAt(0).toUpperCase()}
              </div>
            )}
          </div>

          <div className="flex-1 text-center sm:text-left">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3">
              <h2 className="font-display text-3xl font-500 text-oj-forest">
                {name || user?.name || "Admin User"}
              </h2>
              <span className="rounded bg-oj-forest text-white px-3 py-0.5 font-body text-xs font-600 tracking-wider uppercase">
                {roleDisplay}
              </span>
            </div>

            <div className="mt-3 grid gap-2 sm:grid-cols-3 font-body text-xs text-oj-ink/80">
              <div>
                <span className="font-600 text-oj-forest">Email: </span>
                <span>{email || user?.email || "admin@ojashaircare.com"}</span>
              </div>
              <div>
                <span className="font-600 text-oj-forest">Mobile: </span>
                <span>{phone || user?.phone || "Not specified"}</span>
              </div>
              <div>
                <span className="font-600 text-oj-forest">Last Login: </span>
                <span className="font-mono text-oj-forest">{formattedLastLogin}</span>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 1: PROFILE INFORMATION */}
        <section aria-label="Profile Information" className="border border-oj-forest/15 bg-white/70 p-6 sm:p-8 flex flex-col gap-6 shadow-xs">
          <div className="border-b border-oj-forest/10 pb-3 flex items-center justify-between">
            <h3 className="font-display text-xl font-500 text-oj-forest">1. Profile Information</h3>
            <span className="font-body text-xs text-oj-ink/60">Admin Personal Details</span>
          </div>

          {/* Profile Picture Upload */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 border-b border-oj-forest/10 pb-5">
            {avatar ? (
              <div
                className="h-16 w-16 shrink-0 rounded-full bg-cover bg-center border border-oj-forest/20 shadow-xs"
                style={{ backgroundImage: `url('${avatar}')` }}
              />
            ) : (
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-oj-forest/10 font-display text-xl font-600 text-oj-forest">
                {(name || "A").charAt(0)}
              </div>
            )}
            <div className="flex flex-col gap-1.5">
              <div className="flex flex-wrap gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/jpg,image/png,image/webp"
                  className="hidden"
                  onChange={handleImageUpload}
                />
                <AButton
                  tone="ghost"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingImage}
                >
                  {uploadingImage ? "Uploading…" : "Upload Profile Picture"}
                </AButton>
                {avatar ? (
                  <AButton tone="danger" onClick={() => void removeImage()} disabled={uploadingImage}>
                    Remove
                  </AButton>
                ) : null}
              </div>
              <p className="font-body text-xs text-oj-ink/60">
                Recommended: Square JPG, PNG or WEBP under 5MB.
              </p>
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-3">
            <AField label="Full Name">
              <AInput
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter Full Name"
              />
            </AField>

            <AField label="Email Address">
              <AInput
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@ojashaircare.com"
              />
            </AField>

            <AField label="Mobile Number">
              <AInput
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
              />
            </AField>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <AButton onClick={() => void saveProfile()} disabled={savingProfile || !name.trim() || !email.trim()}>
              {savingProfile ? "Saving Changes…" : "Save Changes"}
            </AButton>
          </div>
        </section>

        {/* SECTION 2: SECURITY */}
        <section aria-label="Security" className="border border-oj-forest/15 bg-white/70 p-6 sm:p-8 flex flex-col gap-6 shadow-xs">
          <div className="border-b border-oj-forest/10 pb-3 flex items-center justify-between">
            <h3 className="font-display text-xl font-500 text-oj-forest">2. Security</h3>
            <span className="font-body text-xs text-oj-ink/60">Account Password &amp; Encryption</span>
          </div>

          <div className="flex flex-col gap-5 max-w-2xl">
            <AField label="Current Password">
              <AInput
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter current password to verify"
              />
            </AField>

            <AField label="New Password">
              <AInput
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new password"
              />
            </AField>

            {/* Password Validation Criteria & Strength Bar */}
            {newPassword ? (
              <div className="flex flex-col gap-2 p-3 bg-white/60 border border-oj-forest/10 rounded-none">
                <div className="flex items-center justify-between text-xs font-body">
                  <span className="text-oj-ink/70">Password Strength:</span>
                  <span className={`font-600 ${passwordStrength.text}`}>{passwordStrength.label}</span>
                </div>
                <div className="h-1.5 w-full bg-gray-200 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${passwordStrength.color}`}
                    style={{ width: `${passwordStrength.score}%` }}
                  />
                </div>

                <div className="grid grid-cols-2 gap-1.5 pt-1 text-[11px] font-body text-oj-ink/70">
                  <div className={passwordCriteria.minLength ? "text-emerald-700 font-500" : "text-gray-400"}>
                    {passwordCriteria.minLength ? "✓" : "•"} Minimum 8 characters
                  </div>
                  <div className={passwordCriteria.hasUpper ? "text-emerald-700 font-500" : "text-gray-400"}>
                    {passwordCriteria.hasUpper ? "✓" : "•"} Uppercase letter (A-Z)
                  </div>
                  <div className={passwordCriteria.hasLower ? "text-emerald-700 font-500" : "text-gray-400"}>
                    {passwordCriteria.hasLower ? "✓" : "•"} Lowercase letter (a-z)
                  </div>
                  <div className={passwordCriteria.hasNumber ? "text-emerald-700 font-500" : "text-gray-400"}>
                    {passwordCriteria.hasNumber ? "✓" : "•"} Number (0-9)
                  </div>
                  <div className={passwordCriteria.hasSpecial ? "text-emerald-700 font-500" : "text-gray-400"}>
                    {passwordCriteria.hasSpecial ? "✓" : "•"} Special character (!@#$)
                  </div>
                </div>
              </div>
            ) : null}

            <AField label="Confirm Password">
              <AInput
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
              />
            </AField>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
              <label className="flex items-center gap-2 cursor-pointer font-body text-xs text-oj-ink/80 select-none">
                <input
                  type="checkbox"
                  checked={showPassword}
                  onChange={(e) => setShowPassword(e.target.checked)}
                  className="rounded border-oj-forest/30"
                />
                Show / Hide Passwords
              </label>

              <AButton
                onClick={() => void savePassword()}
                disabled={savingPassword || !currentPassword || !newPassword || !confirmPassword}
              >
                {savingPassword ? "Updating Password…" : "Update Password"}
              </AButton>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
