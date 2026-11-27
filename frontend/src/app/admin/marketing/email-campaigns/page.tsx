"use client";

import { useCallback, useEffect, useState } from "react";
import { AButton, AField, AInput, ASelect, ATextArea, useAdminApi } from "@/components/admin/kit";
import { useToast } from "@/components/ui/ToastProvider";

interface EmailCampaignAnalytics {
  totalTargeted: number;
  delivered: number;
  opened: number;
  clicked: number;
  bounced: number;
  failed: number;
}

interface EmailCampaignDoc {
  _id: string;
  name: string;
  subject: string;
  previewText?: string;
  body: string;
  bannerImage?: string;
  ctaText?: string;
  ctaLink?: string;
  template: string;
  audience: string;
  targetSegment?: string;
  status: "draft" | "scheduled" | "sending" | "sent" | "failed";
  scheduledAt?: string;
  sentAt?: string;
  createdBy: string;
  analytics: EmailCampaignAnalytics;
  createdAt: string;
  updatedAt: string;
}

interface SegmentOption {
  _id: string;
  name: string;
  slug: string;
}

export default function EmailCampaignsAdminPage() {
  const api = useAdminApi();
  const { toast } = useToast();

  const [campaigns, setCampaigns] = useState<EmailCampaignDoc[]>([]);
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
    name: "",
    subject: "",
    previewText: "",
    body: "<h1>Your Ayurvedic Hair Ritual Awaits</h1><p>Dear customer, experience handcrafted botanical care designed for root strength and scalp hydration.</p>",
    bannerImage: "https://images.unsplash.com/photo-1608248597260-264639906660?auto=format&fit=crop&w=800&q=80",
    ctaText: "Shop Elixirs Now →",
    ctaLink: "/shop",
    template: "Default Ritual Template",
    audience: "All Subscribers",
    targetSegment: "",
    status: "draft" as EmailCampaignDoc["status"],
    scheduledAt: "",
  });

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set("q", search);
    if (statusFilter !== "all") params.set("status", statusFilter);

    const [res, segRes] = await Promise.all([
      api<{ items: EmailCampaignDoc[] }>(`/api/admin/marketing/email-campaigns?${params.toString()}`),
      api<{ items: SegmentOption[] }>("/api/admin/segments"),
    ]);

    if (res?.items) setCampaigns(res.items);
    if (segRes?.items) setSegments(segRes.items);
    setLoading(false);
  }, [api, search, statusFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  function openCreateModal() {
    setEditingId(null);
    setForm({
      name: "",
      subject: "",
      previewText: "",
      body: "<h1>Your Ayurvedic Hair Ritual Awaits</h1><p>Dear customer, experience handcrafted botanical care designed for root strength and scalp hydration.</p>",
      bannerImage: "https://images.unsplash.com/photo-1608248597260-264639906660?auto=format&fit=crop&w=800&q=80",
      ctaText: "Shop Elixirs Now →",
      ctaLink: "/shop",
      template: "Default Ritual Template",
      audience: "All Subscribers",
      targetSegment: "",
      status: "draft",
      scheduledAt: "",
    });
    setIsModalOpen(true);
  }

  function openEditModal(c: EmailCampaignDoc) {
    setEditingId(c._id);
    setForm({
      name: c.name,
      subject: c.subject,
      previewText: c.previewText ?? "",
      body: c.body ?? "",
      bannerImage: c.bannerImage ?? "",
      ctaText: c.ctaText ?? "Shop Elixirs Now →",
      ctaLink: c.ctaLink ?? "/shop",
      template: c.template ?? "Default Ritual Template",
      audience: c.audience ?? "All Subscribers",
      targetSegment: c.targetSegment ?? "",
      status: c.status,
      scheduledAt: c.scheduledAt ? new Date(c.scheduledAt).toISOString().slice(0, 16) : "",
    });
    setIsModalOpen(true);
  }

  async function handleSave(targetStatus?: EmailCampaignDoc["status"]) {
    if (!form.name.trim() || !form.subject.trim()) {
      toast("Please enter campaign name and subject line.", "error");
      return;
    }

    setSaving(true);
    const payload = {
      ...form,
      status: targetStatus || form.status,
    };

    if (editingId) {
      const res = await api<{ item: EmailCampaignDoc }>(`/api/admin/marketing/email-campaigns/${editingId}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      });
      if (res) {
        toast("Campaign updated successfully.");
        setIsModalOpen(false);
        void load();
      }
    } else {
      const res = await api<{ item: EmailCampaignDoc }>("/api/admin/marketing/email-campaigns", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      if (res) {
        toast("Campaign created successfully.");
        setIsModalOpen(false);
        void load();
      }
    }
    setSaving(false);
  }

  async function handleSendNow(id: string) {
    if (!confirm("Are you sure you want to send this email campaign immediately to your audience?")) return;
    const res = await api<{ message: string }>(`/api/admin/marketing/email-campaigns/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ action: "send_now" }),
    });
    if (res) {
      toast(res.message || "Campaign dispatched!");
      void load();
    }
  }

  async function handleDuplicate(id: string) {
    const res = await api<{ message: string }>(`/api/admin/marketing/email-campaigns/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ action: "duplicate" }),
    });
    if (res) {
      toast(res.message || "Campaign duplicated.");
      void load();
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Are you sure you want to delete this email campaign?")) return;
    const res = await api<{ success: boolean }>(`/api/admin/marketing/email-campaigns/${id}`, {
      method: "DELETE",
    });
    if (res?.success) {
      toast("Campaign deleted.");
      void load();
    }
  }

  // Dashboard Aggregates
  const totalCampaigns = campaigns.length;
  const sentCampaigns = campaigns.filter((c) => c.status === "sent");
  const totalDelivered = sentCampaigns.reduce((acc, c) => acc + (c.analytics?.delivered ?? 0), 0);
  const totalOpened = sentCampaigns.reduce((acc, c) => acc + (c.analytics?.opened ?? 0), 0);
  const totalClicked = sentCampaigns.reduce((acc, c) => acc + (c.analytics?.clicked ?? 0), 0);
  const openRate = totalDelivered > 0 ? ((totalOpened / totalDelivered) * 100).toFixed(1) : "0.0";
  const clickRate = totalOpened > 0 ? ((totalClicked / totalOpened) * 100).toFixed(1) : "0.0";

  return (
    <div className="flex flex-col gap-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-500 text-oj-forest">Email Campaigns</h1>
          <p className="mt-1 max-w-2xl font-body text-sm font-300 text-oj-ink/70">
            Create, schedule, and dispatch broadcast marketing emails to customer segments and subscribers.
          </p>
        </div>
        <AButton tone="primary" onClick={openCreateModal}>
          + Create Email Campaign
        </AButton>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-px overflow-hidden border border-oj-forest/15 bg-oj-forest/10 sm:grid-cols-5">
        {[
          { label: "Total Campaigns", value: String(totalCampaigns) },
          { label: "Emails Delivered", value: totalDelivered.toLocaleString() },
          { label: "Avg Open Rate", value: `${openRate}%` },
          { label: "Avg Click Rate", value: `${clickRate}%` },
          { label: "Drafts / Scheduled", value: String(campaigns.filter((c) => c.status !== "sent").length) },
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
            placeholder="Search campaigns by name, subject, or audience…"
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

      {/* Campaign Table */}
      <div className="overflow-x-auto border border-oj-forest/15 bg-white">
        <table className="w-full text-left font-body text-sm">
          <thead className="border-b border-oj-forest/15 bg-oj-cream/60 font-body text-[11px] font-700 uppercase tracking-[0.16em] text-oj-forest">
            <tr>
              <th className="px-5 py-4">Campaign</th>
              <th className="px-5 py-4">Audience</th>
              <th className="px-5 py-4">Status</th>
              <th className="px-5 py-4">Delivered</th>
              <th className="px-5 py-4">Open Rate</th>
              <th className="px-5 py-4">Click Rate</th>
              <th className="px-5 py-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-oj-forest/10">
            {loading ? (
              <tr>
                <td colSpan={7} className="px-5 py-8 text-center text-oj-ink/60">
                  Loading campaigns…
                </td>
              </tr>
            ) : campaigns.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-5 py-8 text-center text-oj-ink/60">
                  No email campaigns found. Click &quot;+ Create Email Campaign&quot; to build your first broadcast.
                </td>
              </tr>
            ) : (
              campaigns.map((c) => {
                const delivered = c.analytics?.delivered ?? 0;
                const opened = c.analytics?.opened ?? 0;
                const clicked = c.analytics?.clicked ?? 0;
                const cOpenRate = delivered > 0 ? ((opened / delivered) * 100).toFixed(1) : "—";
                const cClickRate = opened > 0 ? ((clicked / opened) * 100).toFixed(1) : "—";

                return (
                  <tr key={c._id} className="hover:bg-oj-gold/5 transition-colors">
                    <td className="px-5 py-4">
                      <div>
                        <span className="font-display text-base font-600 text-oj-forest">{c.name}</span>
                        <p className="font-body text-xs text-oj-ink/70">Subject: &quot;{c.subject}&quot;</p>
                      </div>
                    </td>
                    <td className="px-5 py-4 font-body text-xs text-oj-forest font-600">
                      {c.audience}
                      {c.targetSegment ? ` (${c.targetSegment})` : ""}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-block px-2.5 py-1 text-[10px] font-700 uppercase tracking-[0.14em] border ${
                          c.status === "sent"
                            ? "bg-emerald-50 text-emerald-900 border-emerald-300"
                            : c.status === "scheduled"
                              ? "bg-blue-50 text-blue-900 border-blue-300"
                              : "bg-gray-100 text-gray-800 border-gray-300"
                        }`}
                      >
                        {c.status}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-xs font-600 text-oj-forest">
                      {delivered > 0 ? delivered.toLocaleString() : "—"}
                    </td>
                    <td className="px-5 py-4 text-xs font-600 text-emerald-800">
                      {cOpenRate !== "—" ? `${cOpenRate}%` : "—"}
                    </td>
                    <td className="px-5 py-4 text-xs font-600 text-oj-gold">
                      {cClickRate !== "—" ? `${cClickRate}%` : "—"}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {c.status !== "sent" && (
                          <AButton tone="primary" onClick={() => handleSendNow(c._id)}>
                            Send Now
                          </AButton>
                        )}
                        <AButton tone="ghost" onClick={() => openEditModal(c)}>
                          Edit
                        </AButton>
                        <AButton tone="ghost" onClick={() => handleDuplicate(c._id)}>
                          Duplicate
                        </AButton>
                        <AButton tone="danger" onClick={() => handleDelete(c._id)}>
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

      {/* Create / Edit Campaign Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto border border-oj-forest/20 bg-oj-sand p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-oj-forest/15 pb-4">
              <h2 className="font-display text-2xl font-500 text-oj-forest">
                {editingId ? "Edit Email Campaign" : "Create Email Campaign"}
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-lg text-oj-ink/60 hover:text-oj-forest"
              >
                ✕
              </button>
            </div>

            <div className="mt-6 flex flex-col gap-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <AField label="Campaign Name">
                  <AInput
                    placeholder="e.g. Summer scalp hydration festival"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </AField>
                <AField label="Email Subject">
                  <AInput
                    placeholder="e.g. Restore Luster & Root Strength 🌿"
                    value={form.subject}
                    onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  />
                </AField>
              </div>

              <AField label="Preview Text (Inbox Snippet)">
                <AInput
                  placeholder="e.g. Enjoy complimentary Kansa scalp oiling massager on orders above ₹1,999"
                  value={form.previewText}
                  onChange={(e) => setForm({ ...form, previewText: e.target.value })}
                />
              </AField>

              <div className="grid gap-4 sm:grid-cols-2">
                <AField label="Audience Selection">
                  <ASelect
                    value={form.audience}
                    onChange={(e) => setForm({ ...form, audience: e.target.value })}
                  >
                    <option value="All Subscribers">All Subscribers</option>
                    <option value="All Customers">All Customers</option>
                    <option value="Customers by Segment">Customers by Segment</option>
                    <option value="Customers by Purchase History">Customers by Purchase History</option>
                  </ASelect>
                </AField>

                {form.audience === "Customers by Segment" ? (
                  <AField label="Target Segment">
                    <ASelect
                      value={form.targetSegment}
                      onChange={(e) => setForm({ ...form, targetSegment: e.target.value })}
                    >
                      <option value="">Select segment…</option>
                      {segments.map((s) => (
                        <option key={s._id} value={s.slug}>
                          {s.name} ({s.slug})
                        </option>
                      ))}
                    </ASelect>
                  </AField>
                ) : (
                  <AField label="Email Template">
                    <ASelect
                      value={form.template}
                      onChange={(e) => setForm({ ...form, template: e.target.value })}
                    >
                      <option value="Default Ritual Template">Default Ritual Template</option>
                      <option value="Product Showcase">Product Showcase</option>
                      <option value="Newsletter Digest">Newsletter Digest</option>
                      <option value="VIP Flash Sale">VIP Flash Sale</option>
                    </ASelect>
                  </AField>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <AField label="CTA Button Text">
                  <AInput
                    placeholder="e.g. Shop Elixirs Now →"
                    value={form.ctaText}
                    onChange={(e) => setForm({ ...form, ctaText: e.target.value })}
                  />
                </AField>
                <AField label="CTA Destination Link">
                  <AInput
                    placeholder="e.g. /shop or /concerns/hair-fall"
                    value={form.ctaLink}
                    onChange={(e) => setForm({ ...form, ctaLink: e.target.value })}
                  />
                </AField>
              </div>

              <AField label="Upload / Banner Image URL">
                <AInput
                  placeholder="https://images.unsplash.com/photo-..."
                  value={form.bannerImage}
                  onChange={(e) => setForm({ ...form, bannerImage: e.target.value })}
                />
              </AField>

              <AField label="Rich HTML Body Content">
                <ATextArea
                  rows={5}
                  value={form.body}
                  onChange={(e) => setForm({ ...form, body: e.target.value })}
                />
              </AField>

              <AField label="Schedule Broadcast Date & Time (Optional)">
                <AInput
                  type="datetime-local"
                  value={form.scheduledAt}
                  onChange={(e) => setForm({ ...form, scheduledAt: e.target.value })}
                />
              </AField>

              {/* Action Buttons */}
              <div className="mt-4 flex flex-wrap items-center justify-end gap-3 border-t border-oj-forest/15 pt-4">
                <AButton tone="ghost" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </AButton>
                <AButton
                  tone="ghost"
                  disabled={saving}
                  onClick={() => handleSave("draft")}
                >
                  Save as Draft
                </AButton>
                {form.scheduledAt ? (
                  <AButton
                    tone="primary"
                    disabled={saving}
                    onClick={() => handleSave("scheduled")}
                  >
                    Schedule Campaign
                  </AButton>
                ) : (
                  <AButton
                    tone="primary"
                    disabled={saving}
                    onClick={() => handleSave("sent")}
                  >
                    Send Immediately
                  </AButton>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
