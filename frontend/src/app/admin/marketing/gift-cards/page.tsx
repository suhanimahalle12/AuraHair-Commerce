"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AButton, AField, AInput, ATextArea, RupeeInput, StatusChip, useAdminApi } from "@/components/admin/kit";
import { useToast } from "@/components/ui/ToastProvider";
import { formatPaise } from "@/lib/money";

interface Redemption {
  orderNumber: string;
  amountPaise: number;
  redeemedAt: string;
}

interface GiftCardDoc {
  _id: string;
  code: string;
  initialValuePaise: number;
  remainingBalancePaise: number;
  recipientName: string;
  recipientEmail: string;
  senderName?: string;
  message?: string;
  expiryDate: string;
  status: "active" | "redeemed" | "expired" | "disabled";
  redemptions: Redemption[];
  createdAt: string;
}

export default function GiftCardsAdminPage() {
  const api = useAdminApi();
  const { toast } = useToast();

  const [cards, setCards] = useState<GiftCardDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedDetails, setSelectedDetails] = useState<GiftCardDoc | null>(null);

  const [form, setForm] = useState({
    code: "",
    initialValuePaise: 250000, // ₹2,500
    recipientName: "",
    recipientEmail: "",
    senderName: "OJAS Atelier",
    message: "A special Ayurvedic ritual gift for you.",
    expiryDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
    status: "active" as GiftCardDoc["status"],
  });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await api<{ items: GiftCardDoc[] }>("/api/admin/marketing/gift-cards");
    if (res?.items) setCards(res.items);
    setLoading(false);
  }, [api]);

  useEffect(() => {
    void load();
  }, [load]);

  // Dashboard Stats
  const stats = useMemo(() => {
    const total = cards.length;
    const active = cards.filter((c) => c.status === "active").length;
    const redeemed = cards.filter((c) => c.status === "redeemed").length;
    const expired = cards.filter((c) => c.status === "expired").length;

    const totalBalancePaise = cards
      .filter((c) => c.status === "active")
      .reduce((acc, c) => acc + c.remainingBalancePaise, 0);

    return { total, active, redeemed, expired, totalBalancePaise };
  }, [cards]);

  // Filtered List
  const filtered = useMemo(() => {
    return cards.filter((c) => {
      const q = search.toLowerCase().trim();
      const matchQuery =
        !q ||
        c.code.toLowerCase().includes(q) ||
        c.recipientName.toLowerCase().includes(q) ||
        c.recipientEmail.toLowerCase().includes(q);
      const matchStatus = statusFilter === "all" || c.status === statusFilter;
      return matchQuery && matchStatus;
    });
  }, [cards, search, statusFilter]);

  function generateCode() {
    const r1 = Math.floor(1000 + Math.random() * 9000);
    const r2 = Math.floor(1000 + Math.random() * 9000);
    setForm((prev) => ({ ...prev, code: `OJAS-GC-${r1}-${r2}` }));
  }

  function openCreateModal() {
    setEditingId(null);
    const r1 = Math.floor(1000 + Math.random() * 9000);
    const r2 = Math.floor(1000 + Math.random() * 9000);
    setForm({
      code: `OJAS-GC-${r1}-${r2}`,
      initialValuePaise: 250000,
      recipientName: "",
      recipientEmail: "",
      senderName: "OJAS Atelier",
      message: "Enjoy authentic handcrafted Ayurvedic haircare elixirs.",
      expiryDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
      status: "active",
    });
    setIsModalOpen(true);
  }

  function openEditModal(c: GiftCardDoc) {
    setEditingId(c._id);
    setForm({
      code: c.code,
      initialValuePaise: c.initialValuePaise,
      recipientName: c.recipientName,
      recipientEmail: c.recipientEmail,
      senderName: c.senderName ?? "OJAS Atelier",
      message: c.message ?? "",
      expiryDate: new Date(c.expiryDate).toISOString().slice(0, 10),
      status: c.status,
    });
    setIsModalOpen(true);
  }

  async function handleSave() {
    if (!form.recipientName || !form.recipientEmail) {
      toast("Please enter recipient name and valid email address.", "error");
      return;
    }

    setSaving(true);
    if (editingId) {
      const res = await api<{ item: GiftCardDoc }>(`/api/admin/marketing/gift-cards/${editingId}`, {
        method: "PATCH",
        body: JSON.stringify(form),
      });
      setSaving(false);
      if (res?.item) {
        toast("Gift card updated.");
        setIsModalOpen(false);
        void load();
      }
    } else {
      const res = await api<{ item: GiftCardDoc }>("/api/admin/marketing/gift-cards", {
        method: "POST",
        body: JSON.stringify(form),
      });
      setSaving(false);
      if (res?.item) {
        toast("Gift card generated & issued successfully!");
        setIsModalOpen(false);
        void load();
      }
    }
  }

  async function toggleDisable(c: GiftCardDoc) {
    const nextStatus = c.status === "disabled" ? "active" : "disabled";
    const res = await api<{ item: GiftCardDoc }>(`/api/admin/marketing/gift-cards/${c._id}`, {
      method: "PATCH",
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res?.item) {
      toast(`Gift card ${c.code} status updated to ${nextStatus}.`);
      void load();
    }
  }

  async function deleteCard(id: string) {
    if (!confirm("Are you sure you want to delete this gift card?")) return;
    const res = await api<{ success: boolean }>(`/api/admin/marketing/gift-cards/${id}`, {
      method: "DELETE",
    });
    if (res) {
      toast("Gift card deleted.");
      void load();
    }
  }

  function copyCode(code: string) {
    navigator.clipboard.writeText(code);
    toast(`Code ${code} copied to clipboard!`);
  }

  const section = "border border-oj-forest/15 bg-white/40 p-6 flex flex-col gap-4";
  const h2 = "font-display text-xl font-500 text-oj-forest";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-500 text-oj-forest">Gift Cards</h1>
          <p className="mt-1 font-body text-sm font-300 text-oj-ink/70">
            Issue, track, and manage store digital gift cards and redemption transactions.
          </p>
        </div>
        <AButton onClick={openCreateModal}>+ Generate Gift Card</AButton>
      </div>

      {/* Dashboard Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="border border-oj-forest/15 bg-white/40 p-4">
          <p className="font-body text-xs font-500 text-oj-ink/70">Total Gift Cards</p>
          <p className="mt-1 font-display text-2xl font-600 text-oj-forest">{stats.total}</p>
        </div>
        <div className="border border-oj-forest/15 bg-white/40 p-4">
          <p className="font-body text-xs font-500 text-oj-ink/70">Active Cards</p>
          <p className="mt-1 font-display text-2xl font-600 text-emerald-700">{stats.active}</p>
        </div>
        <div className="border border-oj-forest/15 bg-white/40 p-4">
          <p className="font-body text-xs font-500 text-oj-ink/70">Fully Redeemed</p>
          <p className="mt-1 font-display text-2xl font-600 text-oj-forest">{stats.redeemed}</p>
        </div>
        <div className="border border-oj-forest/15 bg-white/40 p-4">
          <p className="font-body text-xs font-500 text-oj-ink/70">Expired Cards</p>
          <p className="mt-1 font-display text-2xl font-600 text-amber-600">{stats.expired}</p>
        </div>
        <div className="border border-oj-forest/15 bg-white/40 p-4">
          <p className="font-body text-xs font-500 text-oj-ink/70">Active Balance Value</p>
          <p className="mt-1 font-display text-2xl font-600 text-oj-gold">{formatPaise(stats.totalBalancePaise)}</p>
        </div>
      </div>

      {/* Controls & Table */}
      <section className={section} aria-label="Gift Cards List">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            <div className="w-full sm:w-64">
              <AInput
                type="search"
                placeholder="Search code, recipient name/email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-md border border-oj-forest/20 bg-white/60 px-3 py-2 font-body text-sm text-oj-forest outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="redeemed">Redeemed</option>
              <option value="expired">Expired</option>
              <option value="disabled">Disabled</option>
            </select>
          </div>
          <p className="font-body text-xs text-oj-ink/70">
            Showing <span className="font-600 text-oj-forest">{filtered.length}</span> gift cards
          </p>
        </div>

        {loading ? (
          <p className="py-8 text-center font-body text-sm text-oj-ink/75" aria-busy="true">
            Loading gift cards…
          </p>
        ) : (
          <div className="overflow-x-auto mt-2">
            <table className="w-full text-left font-body text-sm">
              <thead>
                <tr className="border-b border-oj-forest/15">
                  <th className="px-3 py-2 text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">Gift Card Code</th>
                  <th className="px-3 py-2 text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">Initial Value</th>
                  <th className="px-3 py-2 text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">Remaining Balance</th>
                  <th className="px-3 py-2 text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">Recipient</th>
                  <th className="px-3 py-2 text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">Expiry Date</th>
                  <th className="px-3 py-2 text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">Status</th>
                  <th className="px-3 py-2 text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-oj-forest/10">
                {filtered.map((item) => (
                  <tr key={item._id} className="hover:bg-oj-gold/5 transition-colors">
                    <td className="px-3 py-3 font-mono font-600 text-oj-forest flex items-center gap-2">
                      <span>{item.code}</span>
                      <button
                        type="button"
                        onClick={() => copyCode(item.code)}
                        title="Copy code"
                        className="text-xs text-oj-gold hover:text-oj-forest"
                      >
                        📋
                      </button>
                    </td>
                    <td className="px-3 py-3 font-mono text-oj-ink/80">{formatPaise(item.initialValuePaise)}</td>
                    <td className="px-3 py-3 font-mono font-600 text-oj-forest">{formatPaise(item.remainingBalancePaise)}</td>
                    <td className="px-3 py-3">
                      <p className="font-600 text-oj-forest">{item.recipientName}</p>
                      <p className="text-xs text-oj-ink/60">{item.recipientEmail}</p>
                    </td>
                    <td className="px-3 py-3 text-xs text-oj-ink/75">
                      {new Date(item.expiryDate).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>
                    <td className="px-3 py-3">
                      <StatusChip value={item.status} />
                    </td>
                    <td className="px-3 py-3 text-right flex items-center justify-end gap-2">
                      <AButton tone="ghost" onClick={() => setSelectedDetails(item)}>
                        Details
                      </AButton>
                      <button
                        type="button"
                        onClick={() => toggleDisable(item)}
                        className="font-body text-xs font-600 text-oj-forest hover:text-oj-gold"
                      >
                        {item.status === "disabled" ? "Enable" : "Disable"}
                      </button>
                      <AButton tone="ghost" onClick={() => openEditModal(item)}>
                        Edit
                      </AButton>
                      <AButton tone="danger" onClick={() => deleteCard(item._id)}>
                        Delete
                      </AButton>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-3 py-8 text-center text-oj-ink/60">
                      No gift cards found. Click &ldquo;+ Generate Gift Card&rdquo; to issue one.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Create / Edit Gift Card Modal */}
      {isModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto border border-oj-forest/20 bg-white p-6 shadow-2xl flex flex-col gap-6">
            <div className="flex items-center justify-between border-b border-oj-forest/15 pb-4">
              <h2 className="font-display text-2xl font-500 text-oj-forest">
                {editingId ? "Edit Gift Card" : "Generate Gift Card"}
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-xl text-oj-forest/60 hover:text-oj-forest"
              >
                ✕
              </button>
            </div>

            <div className="flex items-end gap-3">
              <div className="flex-1">
                <AField label="Gift Card Code">
                  <AInput value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} />
                </AField>
              </div>
              <AButton tone="ghost" onClick={generateCode}>
                Auto-Generate Code
              </AButton>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <AField label="Gift Card Value (₹)">
                <RupeeInput
                  valuePaise={form.initialValuePaise}
                  onChange={(v) => setForm({ ...form, initialValuePaise: v ?? 0 })}
                />
              </AField>
              <AField label="Expiry Date">
                <AInput
                  type="date"
                  value={form.expiryDate}
                  onChange={(e) => setForm({ ...form, expiryDate: e.target.value })}
                />
              </AField>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <AField label="Recipient Full Name">
                <AInput
                  value={form.recipientName}
                  onChange={(e) => setForm({ ...form, recipientName: e.target.value })}
                  placeholder="e.g. Meera Nair"
                />
              </AField>
              <AField label="Recipient Email Address">
                <AInput
                  type="email"
                  value={form.recipientEmail}
                  onChange={(e) => setForm({ ...form, recipientEmail: e.target.value })}
                  placeholder="e.g. meera@example.com"
                />
              </AField>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <AField label="Sender Name">
                <AInput
                  value={form.senderName}
                  onChange={(e) => setForm({ ...form, senderName: e.target.value })}
                />
              </AField>
              <AField label="Status">
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as GiftCardDoc["status"] })}
                  className="w-full rounded-md border border-oj-forest/20 bg-white/60 px-3 py-2 font-body text-sm text-oj-forest outline-none"
                >
                  <option value="active">Active</option>
                  <option value="disabled">Disabled</option>
                  <option value="redeemed">Redeemed</option>
                  <option value="expired">Expired</option>
                </select>
              </AField>
            </div>

            <AField label="Personal Message">
              <ATextArea
                rows={2}
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
              />
            </AField>

            <div className="flex items-center justify-end gap-3 border-t border-oj-forest/15 pt-4">
              <AButton tone="ghost" onClick={() => setIsModalOpen(false)}>
                Cancel
              </AButton>
              <AButton onClick={handleSave} disabled={saving}>
                {saving ? "Saving…" : editingId ? "Save Changes" : "Issue Gift Card"}
              </AButton>
            </div>
          </div>
        </div>
      ) : null}

      {/* Gift Card Details & Redemption History Drawer */}
      {selectedDetails ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="relative w-full max-w-xl border border-oj-forest/20 bg-white p-6 shadow-2xl flex flex-col gap-6">
            <div className="flex items-center justify-between border-b border-oj-forest/15 pb-4">
              <div>
                <span className="font-mono text-xs font-700 text-oj-gold uppercase tracking-wider">
                  Gift Card Statement
                </span>
                <h2 className="font-display text-2xl font-500 text-oj-forest font-mono">{selectedDetails.code}</h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDetails(null)}
                className="text-xl text-oj-forest/60 hover:text-oj-forest"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="border border-oj-forest/10 bg-white/60 p-4">
                <p className="font-body text-xs text-oj-ink/70">Initial Issued Amount</p>
                <p className="font-display text-2xl font-600 text-oj-forest">
                  {formatPaise(selectedDetails.initialValuePaise)}
                </p>
              </div>
              <div className="border border-oj-forest/10 bg-white/60 p-4">
                <p className="font-body text-xs text-oj-ink/70">Remaining Balance</p>
                <p className="font-display text-2xl font-600 text-emerald-700">
                  {formatPaise(selectedDetails.remainingBalancePaise)}
                </p>
              </div>
            </div>

            <div className="border border-oj-forest/10 bg-white/60 p-4 flex flex-col gap-2 font-body text-xs">
              <p>
                <strong className="text-oj-forest">Recipient:</strong> {selectedDetails.recipientName} ({selectedDetails.recipientEmail})
              </p>
              <p>
                <strong className="text-oj-forest">Sender:</strong> {selectedDetails.senderName || "OJAS Atelier"}
              </p>
              <p>
                <strong className="text-oj-forest">Message:</strong> &ldquo;{selectedDetails.message || "None"}&rdquo;
              </p>
            </div>

            <div>
              <h3 className="font-display text-lg font-500 text-oj-forest mb-2">Redemption History</h3>
              {selectedDetails.redemptions.length > 0 ? (
                <div className="overflow-x-auto border border-oj-forest/10">
                  <table className="w-full text-left font-body text-xs">
                    <thead>
                      <tr className="border-b border-oj-forest/10 bg-oj-forest/5">
                        <th className="p-2">Order #</th>
                        <th className="p-2">Amount Redeemed</th>
                        <th className="p-2">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-oj-forest/10">
                      {selectedDetails.redemptions.map((r, i) => (
                        <tr key={i}>
                          <td className="p-2 font-mono font-600 text-oj-forest">{r.orderNumber}</td>
                          <td className="p-2 font-mono text-emerald-700">{formatPaise(r.amountPaise)}</td>
                          <td className="p-2 text-oj-ink/70">
                            {new Date(r.redeemedAt).toLocaleDateString("en-IN")}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="font-body text-xs text-oj-ink/60 italic">No redemption transactions recorded yet.</p>
              )}
            </div>

            <AButton tone="ghost" onClick={() => setSelectedDetails(null)}>
              Close Statement
            </AButton>
          </div>
        </div>
      ) : null}
    </div>
  );
}
