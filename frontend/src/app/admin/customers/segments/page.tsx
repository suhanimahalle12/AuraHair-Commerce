"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AButton, AField, AInput, ASelect, ATextArea, AToggle, TagInput, useAdminApi } from "@/components/admin/kit";
import { useToast } from "@/components/ui/ToastProvider";
import { formatPaise } from "@/lib/money";

interface SegmentRules {
  minOrders?: number;
  maxOrders?: number;
  minSpendRupees?: number;
  maxSpendRupees?: number;
  hairConcerns?: string[];
  hasNewsletter?: boolean;
  hasGiftCard?: boolean;
  hasAbandonedCart?: boolean;
}

interface SegmentItem {
  _id: string;
  name: string;
  slug: string;
  description: string;
  type: "automated" | "manual";
  status: "active" | "inactive";
  color?: string;
  rules?: SegmentRules;
  customerCount: number;
  createdAt: string;
  updatedAt: string;
}

interface CustomerRow {
  id: string;
  name: string;
  email: string;
  phone: string;
  createdAt: string;
  segments: string[];
  orderCount: number;
  ltvPaise: number;
}

export default function CustomerSegmentsAdminPage() {
  const api = useAdminApi();
  const { toast } = useToast();

  const [segments, setSegments] = useState<SegmentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const [syncing, setSyncing] = useState(false);

  // Modal states for Create/Edit
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSegment, setEditingSegment] = useState<SegmentItem | null>(null);
  const [saving, setSaving] = useState(false);

  // Form Fields
  const [formName, setFormName] = useState("");
  const [formSlug, setFormSlug] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formType, setFormType] = useState<"automated" | "manual">("manual");
  const [formStatus, setFormStatus] = useState<"active" | "inactive">("active");
  const [formColor, setFormColor] = useState("#2E4034");

  // Rules fields
  const [minOrders, setMinOrders] = useState<string>("");
  const [maxOrders, setMaxOrders] = useState<string>("");
  const [minSpend, setMinSpend] = useState<string>("");
  const [maxSpend, setMaxSpend] = useState<string>("");
  const [hairConcerns, setHairConcerns] = useState<string[]>([]);
  const [hasNewsletter, setHasNewsletter] = useState<boolean>(false);
  const [hasGiftCard, setHasGiftCard] = useState<boolean>(false);
  const [hasAbandonedCart, setHasAbandonedCart] = useState<boolean>(false);

  // View Customers Modal
  const [viewCustomerSegment, setViewCustomerSegment] = useState<SegmentItem | null>(null);
  const [customerList, setCustomerList] = useState<CustomerRow[]>([]);
  const [loadingCustomers, setLoadingCustomers] = useState(false);

  const loadSegments = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set("q", search);
    if (typeFilter !== "all") params.set("type", typeFilter);
    if (statusFilter !== "all") params.set("status", statusFilter);

    const res = await api<{ items: SegmentItem[] }>(`/api/admin/segments?${params.toString()}`);
    if (res?.items) {
      setSegments(res.items);
    }
    setLoading(false);
  }, [api, search, typeFilter, statusFilter]);

  useEffect(() => {
    void loadSegments();
  }, [loadSegments]);

  const handleSync = async () => {
    setSyncing(true);
    const res = await api<{ message: string }>("/api/admin/segments/sync", { method: "POST" });
    setSyncing(false);
    if (res) {
      toast("Customer segments synchronized!");
      void loadSegments();
    }
  };

  const openCreateModal = () => {
    setEditingSegment(null);
    setFormName("");
    setFormSlug("");
    setFormDescription("");
    setFormType("manual");
    setFormStatus("active");
    setFormColor("#2E4034");
    setMinOrders("");
    setMaxOrders("");
    setMinSpend("");
    setMaxSpend("");
    setHairConcerns([]);
    setHasNewsletter(false);
    setHasGiftCard(false);
    setHasAbandonedCart(false);
    setModalOpen(true);
  };

  const openEditModal = (seg: SegmentItem) => {
    setEditingSegment(seg);
    setFormName(seg.name);
    setFormSlug(seg.slug);
    setFormDescription(seg.description ?? "");
    setFormType(seg.type);
    setFormStatus(seg.status);
    setFormColor(seg.color ?? "#2E4034");

    const r = seg.rules ?? {};
    setMinOrders(r.minOrders !== undefined ? String(r.minOrders) : "");
    setMaxOrders(r.maxOrders !== undefined ? String(r.maxOrders) : "");
    setMinSpend(r.minSpendRupees !== undefined ? String(r.minSpendRupees) : "");
    setMaxSpend(r.maxSpendRupees !== undefined ? String(r.maxSpendRupees) : "");
    setHairConcerns(r.hairConcerns ?? []);
    setHasNewsletter(Boolean(r.hasNewsletter));
    setHasGiftCard(Boolean(r.hasGiftCard));
    setHasAbandonedCart(Boolean(r.hasAbandonedCart));

    setModalOpen(true);
  };

  const handleSaveSegment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      toast("Segment name is required.");
      return;
    }

    setSaving(true);
    const rules: SegmentRules = {};
    if (minOrders !== "") rules.minOrders = Number(minOrders);
    if (maxOrders !== "") rules.maxOrders = Number(maxOrders);
    if (minSpend !== "") rules.minSpendRupees = Number(minSpend);
    if (maxSpend !== "") rules.maxSpendRupees = Number(maxSpend);
    if (hairConcerns.length > 0) rules.hairConcerns = hairConcerns;
    if (hasNewsletter) rules.hasNewsletter = true;
    if (hasGiftCard) rules.hasGiftCard = true;
    if (hasAbandonedCart) rules.hasAbandonedCart = true;

    const payload = {
      name: formName.trim(),
      slug: formSlug.trim() || formName.trim().toLowerCase().replace(/\s+/g, "-"),
      description: formDescription.trim(),
      type: formType,
      status: formStatus,
      color: formColor,
      rules: formType === "automated" ? rules : {},
    };

    if (editingSegment) {
      const res = await api<{ segment: SegmentItem }>(`/api/admin/segments/${editingSegment._id}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      });
      if (res) {
        toast("Segment updated successfully.");
        setModalOpen(false);
        void loadSegments();
      }
    } else {
      const res = await api<{ segment: SegmentItem }>("/api/admin/segments", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      if (res) {
        toast("Segment created successfully.");
        setModalOpen(false);
        void loadSegments();
      }
    }
    setSaving(false);
  };

  const toggleStatus = async (seg: SegmentItem) => {
    const nextStatus = seg.status === "active" ? "inactive" : "active";
    const res = await api<{ segment: SegmentItem }>(`/api/admin/segments/${seg._id}`, {
      method: "PATCH",
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res) {
      toast(`Segment ${nextStatus === "active" ? "activated" : "deactivated"}.`);
      void loadSegments();
    }
  };

  const handleDelete = async (seg: SegmentItem) => {
    if (!confirm(`Are you sure you want to delete segment "${seg.name}"?`)) return;
    const res = await api<{ success: boolean }>(`/api/admin/segments/${seg._id}`, {
      method: "DELETE",
    });
    if (res?.success) {
      toast("Segment deleted.");
      void loadSegments();
    }
  };

  const openCustomerList = async (seg: SegmentItem) => {
    setViewCustomerSegment(seg);
    setLoadingCustomers(true);
    const res = await api<{ customers: CustomerRow[] }>(`/api/admin/segments/${seg._id}`);
    if (res?.customers) {
      setCustomerList(res.customers);
    }
    setLoadingCustomers(false);
  };

  const totalSegments = segments.length;
  const activeCount = segments.filter((s) => s.status === "active").length;
  const automatedCount = segments.filter((s) => s.type === "automated").length;
  const totalEnrolled = segments.reduce((sum, s) => sum + (s.customerCount ?? 0), 0);

  const formatRulesSummary = (rules?: SegmentRules) => {
    if (!rules || Object.keys(rules).length === 0) return "Manual Assignment";
    const parts: string[] = [];
    if (rules.minOrders !== undefined) parts.push(`Min orders: ${rules.minOrders}`);
    if (rules.maxOrders !== undefined) parts.push(`Max orders: ${rules.maxOrders}`);
    if (rules.minSpendRupees !== undefined) parts.push(`Min spend: ₹${rules.minSpendRupees.toLocaleString()}`);
    if (rules.maxSpendRupees !== undefined) parts.push(`Max spend: ₹${rules.maxSpendRupees.toLocaleString()}`);
    if (rules.hairConcerns && rules.hairConcerns.length > 0) parts.push(`Concerns: ${rules.hairConcerns.join(", ")}`);
    if (rules.hasNewsletter) parts.push("Newsletter Subscribed");
    if (rules.hasGiftCard) parts.push("Gift Card User");
    if (rules.hasAbandonedCart) parts.push("Cart Abandoned");
    return parts.join(" • ") || "Custom Rules";
  };

  return (
    <div className="flex flex-col gap-8">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-500 text-oj-forest">Customer Segments</h1>
          <p className="mt-1 max-w-2xl font-body text-sm font-300 text-oj-ink/70">
            Create automated and manual customer segments to deliver personalized recommendations, exclusive perks, and targeted marketing campaigns.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <AButton tone="ghost" disabled={syncing} onClick={handleSync}>
            {syncing ? "Synchronizing…" : "↻ Sync Engine"}
          </AButton>
          <AButton tone="primary" onClick={openCreateModal}>
            + Create Segment
          </AButton>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-px overflow-hidden border border-oj-forest/15 bg-oj-forest/10 sm:grid-cols-4">
        {[
          { label: "Total Segments", value: String(totalSegments) },
          { label: "Active Segments", value: String(activeCount) },
          { label: "Automated Rules", value: String(automatedCount) },
          { label: "Segment Enrollments", value: totalEnrolled.toLocaleString() },
        ].map((stat) => (
          <div key={stat.label} className="bg-oj-cream p-5 text-center">
            <p className="font-body text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">
              {stat.label}
            </p>
            <p className="mt-1 font-display text-2xl font-500 text-oj-forest">{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Search & Filters */}
      <div className="flex flex-wrap items-center justify-between gap-4 border border-oj-forest/15 bg-white/40 p-4">
        <div className="min-w-64 flex-1">
          <AInput
            placeholder="Search segments by name, slug or description…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-3">
          <div className="w-40">
            <ASelect value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
              <option value="all">All Types</option>
              <option value="automated">Automated</option>
              <option value="manual">Manual</option>
            </ASelect>
          </div>
          <div className="w-40">
            <ASelect value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </ASelect>
          </div>
        </div>
      </div>

      {/* Segments Table */}
      <div className="overflow-x-auto border border-oj-forest/15 bg-white">
        <table className="w-full text-left font-body text-sm">
          <thead className="border-b border-oj-forest/15 bg-oj-cream/60 font-body text-[11px] font-700 uppercase tracking-[0.16em] text-oj-forest">
            <tr>
              <th className="px-5 py-4">Segment</th>
              <th className="px-5 py-4">Type</th>
              <th className="px-5 py-4">Rules Summary</th>
              <th className="px-5 py-4">Customers</th>
              <th className="px-5 py-4">Status</th>
              <th className="px-5 py-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-oj-forest/10">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-5 py-8 text-center text-oj-ink/60">
                  Loading segments…
                </td>
              </tr>
            ) : segments.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-5 py-8 text-center text-oj-ink/60">
                  No segments found. Click &quot;+ Create Segment&quot; to create your first customer segment.
                </td>
              </tr>
            ) : (
              segments.map((seg) => (
                <tr key={seg._id} className="hover:bg-oj-gold/5 transition-colors">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="h-3 w-3 rounded-full shrink-0"
                        style={{ backgroundColor: seg.color ?? "#2E4034" }}
                      />
                      <div>
                        <span className="font-display text-base font-600 text-oj-forest">{seg.name}</span>
                        <p className="font-body text-xs text-oj-ink/60">{seg.slug}</p>
                        {seg.description ? (
                          <p className="mt-0.5 font-body text-xs text-oj-ink/75 max-w-sm line-clamp-1">
                            {seg.description}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={`inline-block px-2.5 py-1 text-[10px] font-700 uppercase tracking-[0.14em] ${
                        seg.type === "automated"
                          ? "bg-oj-forest/10 text-oj-forest border border-oj-forest/20"
                          : "bg-oj-gold/15 text-amber-900 border border-oj-gold/30"
                      }`}
                    >
                      {seg.type}
                    </span>
                  </td>
                  <td className="px-5 py-4 font-body text-xs text-oj-ink/80 max-w-xs">
                    {formatRulesSummary(seg.rules)}
                  </td>
                  <td className="px-5 py-4">
                    <button
                      type="button"
                      onClick={() => openCustomerList(seg)}
                      className="font-body text-xs font-600 text-oj-forest underline decoration-oj-gold/50 hover:text-oj-gold"
                    >
                      {seg.customerCount} customer{seg.customerCount === 1 ? "" : "s"}
                    </button>
                  </td>
                  <td className="px-5 py-4">
                    <button
                      type="button"
                      onClick={() => toggleStatus(seg)}
                      className={`px-2.5 py-1 text-[10px] font-700 uppercase tracking-[0.14em] border transition-colors ${
                        seg.status === "active"
                          ? "border-emerald-800/30 bg-emerald-50 text-emerald-900 hover:bg-emerald-100"
                          : "border-gray-300 bg-gray-100 text-gray-700 hover:bg-gray-200"
                      }`}
                    >
                      {seg.status}
                    </button>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <AButton tone="ghost" onClick={() => openEditModal(seg)}>
                        Edit
                      </AButton>
                      <AButton tone="danger" onClick={() => handleDelete(seg)}>
                        Delete
                      </AButton>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Create / Edit Segment Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto border border-oj-forest/20 bg-oj-sand p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-oj-forest/15 pb-4">
              <h2 className="font-display text-2xl font-500 text-oj-forest">
                {editingSegment ? `Edit Segment: ${editingSegment.name}` : "Create Customer Segment"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-lg text-oj-ink/60 hover:text-oj-forest"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveSegment} className="mt-6 flex flex-col gap-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <AField label="Segment Name">
                  <AInput
                    placeholder="e.g. VIP Customer"
                    value={formName}
                    onChange={(e) => {
                      setFormName(e.target.value);
                      if (!editingSegment) {
                        setFormSlug(e.target.value.toLowerCase().replace(/\s+/g, "-"));
                      }
                    }}
                  />
                </AField>
                <AField label="Segment Slug">
                  <AInput
                    placeholder="e.g. vip-customer"
                    value={formSlug}
                    onChange={(e) => setFormSlug(e.target.value)}
                  />
                </AField>
              </div>

              <AField label="Description">
                <ATextArea
                  rows={2}
                  placeholder="Explain who belongs to this customer segment…"
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                />
              </AField>

              <div className="grid gap-4 sm:grid-cols-3">
                <AField label="Segment Type">
                  <ASelect
                    value={formType}
                    onChange={(e) => setFormType(e.target.value as "automated" | "manual")}
                  >
                    <option value="manual">Manual (Admin assigned)</option>
                    <option value="automated">Automated (Rule based)</option>
                  </ASelect>
                </AField>
                <AField label="Status">
                  <ASelect
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as "active" | "inactive")}
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </ASelect>
                </AField>
                <AField label="Badge Color">
                  <AInput
                    type="color"
                    value={formColor}
                    onChange={(e) => setFormColor(e.target.value)}
                  />
                </AField>
              </div>

              {/* Automated Rules Configuration */}
              {formType === "automated" && (
                <div className="border border-oj-forest/15 bg-white/50 p-5 flex flex-col gap-4">
                  <h3 className="font-display text-lg font-500 text-oj-forest">Automated Rules Criteria</h3>
                  <p className="font-body text-xs text-oj-ink/70">
                    Customers matching all defined conditions will be automatically enrolled into this segment.
                  </p>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <AField label="Min Settled Orders">
                      <AInput
                        type="number"
                        min="0"
                        placeholder="e.g. 5"
                        value={minOrders}
                        onChange={(e) => setMinOrders(e.target.value)}
                      />
                    </AField>
                    <AField label="Max Settled Orders">
                      <AInput
                        type="number"
                        min="0"
                        placeholder="e.g. 0"
                        value={maxOrders}
                        onChange={(e) => setMaxOrders(e.target.value)}
                      />
                    </AField>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <AField label="Min Spend (₹)">
                      <AInput
                        type="number"
                        min="0"
                        placeholder="e.g. 5000"
                        value={minSpend}
                        onChange={(e) => setMinSpend(e.target.value)}
                      />
                    </AField>
                    <AField label="Max Spend (₹)">
                      <AInput
                        type="number"
                        min="0"
                        placeholder="e.g. 10000"
                        value={maxSpend}
                        onChange={(e) => setMaxSpend(e.target.value)}
                      />
                    </AField>
                  </div>

                  <AField label="Hair Concerns (Match any tag)">
                    <TagInput
                      values={hairConcerns}
                      onChange={setHairConcerns}
                      placeholder="hair-fall, dry-hair, dandruff… + Enter"
                    />
                  </AField>

                  <div className="grid gap-3 sm:grid-cols-3 pt-2">
                    <AToggle
                      label="Newsletter Subscriber"
                      checked={hasNewsletter}
                      onChange={setHasNewsletter}
                    />
                    <AToggle
                      label="Gift Card Customer"
                      checked={hasGiftCard}
                      onChange={setHasGiftCard}
                    />
                    <AToggle
                      label="Cart Abandoned"
                      checked={hasAbandonedCart}
                      onChange={setHasAbandonedCart}
                    />
                  </div>
                </div>
              )}

              <div className="mt-4 flex items-center justify-end gap-3 border-t border-oj-forest/15 pt-4">
                <AButton tone="ghost" onClick={() => setModalOpen(false)}>
                  Cancel
                </AButton>
                <AButton type="submit" tone="primary" disabled={saving}>
                  {saving ? "Saving…" : editingSegment ? "Save Changes" : "Create Segment"}
                </AButton>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Customers Modal */}
      {viewCustomerSegment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="max-h-[85vh] w-full max-w-3xl overflow-hidden border border-oj-forest/20 bg-oj-sand flex flex-col p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-oj-forest/15 pb-4">
              <div>
                <h2 className="font-display text-2xl font-500 text-oj-forest">
                  Customers in &quot;{viewCustomerSegment.name}&quot;
                </h2>
                <p className="font-body text-xs text-oj-ink/70">
                  {viewCustomerSegment.slug} • {customerList.length} matching customer{customerList.length === 1 ? "" : "s"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewCustomerSegment(null)}
                className="text-lg text-oj-ink/60 hover:text-oj-forest"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 flex-1 overflow-y-auto border border-oj-forest/15 bg-white">
              {loadingCustomers ? (
                <p className="p-8 text-center font-body text-sm text-oj-ink/60">Loading customer list…</p>
              ) : customerList.length === 0 ? (
                <p className="p-8 text-center font-body text-sm text-oj-ink/60">
                  No customers are currently in this segment.
                </p>
              ) : (
                <table className="w-full text-left font-body text-sm">
                  <thead className="border-b border-oj-forest/10 bg-oj-cream/50 text-[10px] font-700 uppercase tracking-[0.16em] text-oj-forest">
                    <tr>
                      <th className="px-4 py-3">Customer</th>
                      <th className="px-4 py-3">Joined</th>
                      <th className="px-4 py-3">Orders</th>
                      <th className="px-4 py-3">Lifetime Spend</th>
                      <th className="px-4 py-3 text-right">Profile</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-oj-forest/10">
                    {customerList.map((c) => (
                      <tr key={c.id} className="hover:bg-oj-gold/5">
                        <td className="px-4 py-3 font-body font-500 text-oj-forest">
                          <div>{c.name}</div>
                          <div className="text-xs text-oj-ink/60">{c.email}</div>
                        </td>
                        <td className="px-4 py-3 text-xs text-oj-ink/70">
                          {new Date(c.createdAt).toLocaleDateString("en-IN", { dateStyle: "medium" })}
                        </td>
                        <td className="px-4 py-3 text-xs text-oj-forest font-600">{c.orderCount}</td>
                        <td className="px-4 py-3 text-xs text-oj-forest font-600">
                          {formatPaise(c.ltvPaise)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Link
                            href={`/admin/customers/${c.id}`}
                            className="font-body text-xs font-600 text-oj-forest underline hover:text-oj-gold"
                          >
                            View Customer →
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
