"use client";

import { useCallback, useEffect, useState } from "react";
import { AButton, AField, AInput, ASelect, ATextArea, useAdminApi } from "@/components/admin/kit";
import { useToast } from "@/components/ui/ToastProvider";

interface PushNotificationAnalytics {
  totalSent: number;
  delivered: number;
  failed: number;
  opened: number;
  clicked: number;
}

interface PushNotificationDoc {
  _id: string;
  title: string;
  message: string;
  bannerImage?: string;
  ctaText?: string;
  landingUrl?: string;
  targetAudience: string;
  targetSegment?: string;
  status: "draft" | "scheduled" | "sending" | "sent" | "failed";
  scheduledAt?: string;
  sentAt?: string;
  analytics: PushNotificationAnalytics;
  createdAt: string;
  updatedAt: string;
}

interface SegmentOption {
  _id: string;
  name: string;
  slug: string;
}

export default function PushNotificationsAdminPage() {
  const api = useAdminApi();
  const { toast } = useToast();

  const [notifications, setNotifications] = useState<PushNotificationDoc[]>([]);
  const [segments, setSegments] = useState<SegmentOption[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Form State
  const [form, setForm] = useState({
    title: "",
    message: "",
    bannerImage: "https://images.unsplash.com/photo-1608248597260-264639906660?auto=format&fit=crop&w=400&q=80",
    ctaText: "View Offer →",
    landingUrl: "/shop",
    targetAudience: "All App Users",
    targetSegment: "",
    status: "draft" as PushNotificationDoc["status"],
    scheduledAt: "",
  });

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set("q", search);
    if (statusFilter !== "all") params.set("status", statusFilter);

    const [res, segRes] = await Promise.all([
      api<{ items: PushNotificationDoc[] }>(`/api/admin/marketing/push-notifications?${params.toString()}`),
      api<{ items: SegmentOption[] }>("/api/admin/segments"),
    ]);

    if (res?.items) setNotifications(res.items);
    if (segRes?.items) setSegments(segRes.items);
    setLoading(false);
  }, [api, search, statusFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  function openCreateModal() {
    setEditingId(null);
    setForm({
      title: "",
      message: "",
      bannerImage: "https://images.unsplash.com/photo-1608248597260-264639906660?auto=format&fit=crop&w=400&q=80",
      ctaText: "View Offer →",
      landingUrl: "/shop",
      targetAudience: "All App Users",
      targetSegment: "",
      status: "draft",
      scheduledAt: "",
    });
    setIsModalOpen(true);
  }

  function openEditModal(n: PushNotificationDoc) {
    setEditingId(n._id);
    setForm({
      title: n.title,
      message: n.message,
      bannerImage: n.bannerImage ?? "",
      ctaText: n.ctaText ?? "View Offer →",
      landingUrl: n.landingUrl ?? "/shop",
      targetAudience: n.targetAudience ?? "All App Users",
      targetSegment: n.targetSegment ?? "",
      status: n.status,
      scheduledAt: n.scheduledAt ? new Date(n.scheduledAt).toISOString().slice(0, 16) : "",
    });
    setIsModalOpen(true);
  }

  async function handleSave(targetStatus?: PushNotificationDoc["status"]) {
    if (!form.title.trim() || !form.message.trim()) {
      toast("Please enter notification title and message body.", "error");
      return;
    }

    setSaving(true);
    const payload = {
      ...form,
      status: targetStatus || form.status,
    };

    if (editingId) {
      const res = await api<{ item: PushNotificationDoc }>(`/api/admin/marketing/push-notifications/${editingId}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      });
      if (res) {
        toast("Push notification updated successfully.");
        setIsModalOpen(false);
        void load();
      }
    } else {
      const res = await api<{ item: PushNotificationDoc }>("/api/admin/marketing/push-notifications", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      if (res) {
        toast("Push notification created successfully.");
        setIsModalOpen(false);
        void load();
      }
    }
    setSaving(false);
  }

  async function handleSendNow(id: string) {
    if (!confirm("Are you sure you want to broadcast this push notification now?")) return;
    const res = await api<{ message: string }>(`/api/admin/marketing/push-notifications/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ action: "send_now" }),
    });
    if (res) {
      toast(res.message || "Notification broadcasted!");
      void load();
    }
  }

  async function handleDuplicate(id: string) {
    const res = await api<{ message: string }>(`/api/admin/marketing/push-notifications/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ action: "duplicate" }),
    });
    if (res) {
      toast(res.message || "Notification duplicated.");
      void load();
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Are you sure you want to delete this notification history entry?")) return;
    const res = await api<{ success: boolean }>(`/api/admin/marketing/push-notifications/${id}`, {
      method: "DELETE",
    });
    if (res?.success) {
      toast("Notification deleted.");
      void load();
    }
  }

  // Dashboard Aggregates
  const totalNotifications = notifications.length;
  const sentNotifications = notifications.filter((n) => n.status === "sent");
  const totalDelivered = sentNotifications.reduce((acc, n) => acc + (n.analytics?.delivered ?? 0), 0);
  const totalClicked = sentNotifications.reduce((acc, n) => acc + (n.analytics?.clicked ?? 0), 0);
  const clickThroughRate = totalDelivered > 0 ? ((totalClicked / totalDelivered) * 100).toFixed(1) : "0.0";

  return (
    <div className="flex flex-col gap-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-500 text-oj-forest">Push Notifications</h1>
          <p className="mt-1 max-w-2xl font-body text-sm font-300 text-oj-ink/70">
            Broadcast web and mobile push notifications to customer devices with deep links and CTA buttons.
          </p>
        </div>
        <AButton tone="primary" onClick={openCreateModal}>
          + Create Push Notification
        </AButton>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-px overflow-hidden border border-oj-forest/15 bg-oj-forest/10 sm:grid-cols-4">
        {[
          { label: "Total Broadcasts", value: String(totalNotifications) },
          { label: "Pushes Delivered", value: totalDelivered.toLocaleString() },
          { label: "Total CTR", value: `${clickThroughRate}%` },
          { label: "Active History Entries", value: String(notifications.length) },
        ].map((stat) => (
          <div key={stat.label} className="bg-oj-cream p-5 text-center">
            <p className="font-body text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">
              {stat.label}
            </p>
            <p className="mt-1 font-display text-2xl font-500 text-oj-forest">{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 border border-oj-forest/15 bg-white/40 p-4">
        <div className="min-w-64 flex-1">
          <AInput
            placeholder="Search push history by title, message, or audience…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="w-44">
          <ASelect value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">All Statuses</option>
            <option value="draft">Draft</option>
            <option value="scheduled">Scheduled</option>
            <option value="sent">Sent</option>
          </ASelect>
        </div>
      </div>

      {/* Notification Table */}
      <div className="overflow-x-auto border border-oj-forest/15 bg-white">
        <table className="w-full text-left font-body text-sm">
          <thead className="border-b border-oj-forest/15 bg-oj-cream/60 font-body text-[11px] font-700 uppercase tracking-[0.16em] text-oj-forest">
            <tr>
              <th className="px-5 py-4">Notification</th>
              <th className="px-5 py-4">Audience</th>
              <th className="px-5 py-4">Destination</th>
              <th className="px-5 py-4">Status</th>
              <th className="px-5 py-4">Delivered</th>
              <th className="px-5 py-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-oj-forest/10">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-5 py-8 text-center text-oj-ink/60">
                  Loading notification history…
                </td>
              </tr>
            ) : notifications.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-5 py-8 text-center text-oj-ink/60">
                  No push notifications found. Click &quot;+ Create Push Notification&quot; to launch a broadcast.
                </td>
              </tr>
            ) : (
              notifications.map((n) => {
                const delivered = n.analytics?.delivered ?? 0;

                return (
                  <tr key={n._id} className="hover:bg-oj-gold/5 transition-colors">
                    <td className="px-5 py-4">
                      <div>
                        <span className="font-display text-base font-600 text-oj-forest">{n.title}</span>
                        <p className="font-body text-xs text-oj-ink/75 max-w-xs line-clamp-1">{n.message}</p>
                      </div>
                    </td>
                    <td className="px-5 py-4 font-body text-xs text-oj-forest font-600">
                      {n.targetAudience}
                      {n.targetSegment ? ` (${n.targetSegment})` : ""}
                    </td>
                    <td className="px-5 py-4 font-body text-xs text-oj-ink/75">
                      {n.landingUrl}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-block px-2.5 py-1 text-[10px] font-700 uppercase tracking-[0.14em] border ${
                          n.status === "sent"
                            ? "bg-emerald-50 text-emerald-900 border-emerald-300"
                            : n.status === "scheduled"
                              ? "bg-blue-50 text-blue-900 border-blue-300"
                              : "bg-gray-100 text-gray-800 border-gray-300"
                        }`}
                      >
                        {n.status}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-xs font-600 text-oj-forest">
                      {delivered > 0 ? delivered.toLocaleString() : "—"}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {n.status !== "sent" && (
                          <AButton tone="primary" onClick={() => handleSendNow(n._id)}>
                            Send Now
                          </AButton>
                        )}
                        <AButton tone="ghost" onClick={() => openEditModal(n)}>
                          Edit
                        </AButton>
                        <AButton tone="ghost" onClick={() => handleDuplicate(n._id)}>
                          Duplicate
                        </AButton>
                        <AButton tone="danger" onClick={() => handleDelete(n._id)}>
                          Delete
                        </AButton>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Create / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto border border-oj-forest/20 bg-oj-sand p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-oj-forest/15 pb-4">
              <h2 className="font-display text-2xl font-500 text-oj-forest">
                {editingId ? "Edit Push Notification" : "Create Push Notification"}
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-lg text-oj-ink/60 hover:text-oj-forest"
              >
                ✕
              </button>
            </div>

            <div className="mt-6 grid gap-6 sm:grid-cols-12">
              {/* Form Controls */}
              <div className="sm:col-span-7 flex flex-col gap-4">
                <AField label="Notification Title">
                  <AInput
                    placeholder="e.g. Flash Deal Alert 🌿"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                  />
                </AField>

                <AField label="Notification Message Body">
                  <ATextArea
                    rows={3}
                    placeholder="e.g. Enjoy 20% off all botanical hair elixirs today only!"
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                  />
                </AField>

                <div className="grid gap-4 sm:grid-cols-2">
                  <AField label="Target Audience">
                    <ASelect
                      value={form.targetAudience}
                      onChange={(e) => setForm({ ...form, targetAudience: e.target.value })}
                    >
                      <option value="All App Users">All App Users</option>
                      <option value="Customers by Segment">Customers by Segment</option>
                      <option value="Newsletter Subscribers">Newsletter Subscribers</option>
                      <option value="Cart Abandoners">Cart Abandoners</option>
                    </ASelect>
                  </AField>

                  {form.targetAudience === "Customers by Segment" ? (
                    <AField label="Target Segment">
                      <ASelect
                        value={form.targetSegment}
                        onChange={(e) => setForm({ ...form, targetSegment: e.target.value })}
                      >
                        <option value="">Select segment…</option>
                        {segments.map((s) => (
                          <option key={s._id} value={s.slug}>
                            {s.name}
                          </option>
                        ))}
                      </ASelect>
                    </AField>
                  ) : (
                    <AField label="CTA Button Text">
                      <AInput
                        placeholder="e.g. View Offer →"
                        value={form.ctaText}
                        onChange={(e) => setForm({ ...form, ctaText: e.target.value })}
                      />
                    </AField>
                  )}
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <AField label="Destination / Landing URL">
                    <AInput
                      placeholder="e.g. /shop or /concerns/hair-fall"
                      value={form.landingUrl}
                      onChange={(e) => setForm({ ...form, landingUrl: e.target.value })}
                    />
                  </AField>

                  <AField label="Notification Banner URL">
                    <AInput
                      placeholder="https://..."
                      value={form.bannerImage}
                      onChange={(e) => setForm({ ...form, bannerImage: e.target.value })}
                    />
                  </AField>
                </div>

                <AField label="Schedule Broadcast Date & Time (Optional)">
                  <AInput
                    type="datetime-local"
                    value={form.scheduledAt}
                    onChange={(e) => setForm({ ...form, scheduledAt: e.target.value })}
                  />
                </AField>
              </div>

              {/* Live Preview Card */}
              <div className="sm:col-span-5 flex flex-col gap-3">
                <span className="font-body text-[10px] font-700 uppercase tracking-[0.18em] text-oj-forest">
                  Live Device Push Preview
                </span>
                <div className="border border-oj-forest/20 bg-oj-forest p-4 text-oj-sand rounded-md shadow-xl flex flex-col gap-2.5">
                  <div className="flex items-center justify-between text-[11px] opacity-75">
                    <span className="font-semibold text-oj-gold">OJAS AYURVEDIC</span>
                    <span>now</span>
                  </div>
                  <h4 className="font-display text-base font-600 text-oj-gold">
                    {form.title || "Notification Title"}
                  </h4>
                  <p className="font-body text-xs text-oj-sand/85">
                    {form.message || "Your broadcast message will appear here on customer devices."}
                  </p>
                  {form.bannerImage && (
                    <img
                      src={form.bannerImage}
                      alt="Push preview"
                      className="h-28 w-full object-cover rounded-sm border border-oj-gold/20"
                    />
                  )}
                  <div className="mt-1 flex items-center justify-between border-t border-oj-gold/20 pt-2 text-xs font-600 text-oj-gold">
                    <span>{form.ctaText || "View Offer →"}</span>
                    <span className="text-[10px] opacity-60">{form.landingUrl}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-oj-forest/15 pt-4">
              <AButton tone="ghost" onClick={() => setIsModalOpen(false)}>
                Cancel
              </AButton>
              <AButton tone="ghost" disabled={saving} onClick={() => handleSave("draft")}>
                Save Draft
              </AButton>
              {form.scheduledAt ? (
                <AButton tone="primary" disabled={saving} onClick={() => handleSave("scheduled")}>
                  Schedule Broadcast
                </AButton>
              ) : (
                <AButton tone="primary" disabled={saving} onClick={() => handleSave("sent")}>
                  Send Now
                </AButton>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
