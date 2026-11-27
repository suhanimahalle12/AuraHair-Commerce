"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AButton, AField, AInput, ATextArea, StatusChip, useAdminApi } from "@/components/admin/kit";
import { useToast } from "@/components/ui/ToastProvider";
import { formatPaise } from "@/lib/money";

interface ReturnItem {
  name: string;
  sku: string;
  qty: number;
  pricePaise: number;
  image: string;
}

interface ReturnRecord {
  id: string; // RMA ID
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  items: ReturnItem[];
  reason: string;
  customerNotes: string;
  uploadedImages: string[];
  status: "pending" | "approved" | "rejected" | "received" | "completed";
  requestedDate: string;
  assignedStaff: string;
  internalNotes: string;
  timeline: { title: string; date: string; note?: string }[];
  refundAmountPaise: number;
}

/** Shape of /api/admin/returns items as consumed by loadReturns below. */
type ReturnApiItem = Pick<ReturnRecord, "orderNumber" | "customerName" | "customerEmail" | "reason" | "status"> &
  Partial<
    Pick<
      ReturnRecord,
      | "customerPhone"
      | "items"
      | "customerNotes"
      | "uploadedImages"
      | "assignedStaff"
      | "internalNotes"
      | "timeline"
      | "refundAmountPaise"
      | "requestedDate"
    >
  > & { rmaId: string; createdAt?: string };

const INITIAL_RETURNS: ReturnRecord[] = [
  {
    id: "RMA-2026-0041",
    orderNumber: "OJ-2026-000104",
    customerName: "Asha Rao",
    customerEmail: "asha.rao@example.com",
    customerPhone: "+91 98765 43210",
    items: [
      {
        name: "Kansa Scalp Massage Oil (200 ml)",
        sku: "OJ-OIL-KANSA-200",
        qty: 1,
        pricePaise: 245000,
        image: "https://images.unsplash.com/photo-1608248597260-264639906660?auto=format&fit=crop&w=200&q=80",
      },
    ],
    reason: "Damaged in Transit",
    customerNotes: "The bottle seal was broken during shipment and oil leaked inside the box.",
    uploadedImages: [
      "https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=400&q=80",
    ],
    status: "pending",
    requestedDate: "2026-07-24 14:30",
    assignedStaff: "Rahul Varma",
    internalNotes: "Customer sent photo proof of broken seal. Pending warehouse inspection approval.",
    timeline: [
      { title: "Return Requested by Customer", date: "2026-07-24 14:30", note: "Reason: Damaged in Transit" },
    ],
    refundAmountPaise: 245000,
  },
  {
    id: "RMA-2026-0039",
    orderNumber: "OJ-2026-000098",
    customerName: "Priya Sharma",
    customerEmail: "priya.s@example.com",
    customerPhone: "+91 98123 45678",
    items: [
      {
        name: "Hibiscus & Amla Nourishing Elixir (100 ml)",
        sku: "OJ-ELX-AMLA-100",
        qty: 2,
        pricePaise: 380000,
        image: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=200&q=80",
      },
    ],
    reason: "Wrong Item Received",
    customerNotes: "I ordered the 200ml bottle but received two 100ml bottles instead.",
    uploadedImages: [],
    status: "approved",
    requestedDate: "2026-07-22 10:15",
    assignedStaff: "Ananya Sen",
    internalNotes: "Pre-paid return pickup scheduled with Bluedart.",
    timeline: [
      { title: "Return Requested", date: "2026-07-22 10:15" },
      { title: "Return Approved & RMA Issued", date: "2026-07-22 11:00", note: "RMA # RMA-2026-0039 generated" },
    ],
    refundAmountPaise: 380000,
  },
  {
    id: "RMA-2026-0035",
    orderNumber: "OJ-2026-000082",
    customerName: "Vikram Malhotra",
    customerEmail: "vikram.m@example.com",
    customerPhone: "+91 99887 76655",
    items: [
      {
        name: "Bhringraj & Neem Scalp Scrub",
        sku: "OJ-SCR-NEEM-150",
        qty: 1,
        pricePaise: 185000,
        image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80",
      },
    ],
    reason: "Changed Mind",
    customerNotes: "Unopened product, decided to get the oil ritual set instead.",
    uploadedImages: [],
    status: "received",
    requestedDate: "2026-07-18 16:45",
    assignedStaff: "Rahul Varma",
    internalNotes: "Package received at Mumbai fulfillment center. Seal intact.",
    timeline: [
      { title: "Return Requested", date: "2026-07-18 16:45" },
      { title: "Return Approved", date: "2026-07-19 09:30" },
      { title: "Package Received at Warehouse", date: "2026-07-23 15:20", note: "Verified seal intact" },
    ],
    refundAmountPaise: 185000,
  },
  {
    id: "RMA-2026-0030",
    orderNumber: "OJ-2026-000065",
    customerName: "Meera Nair",
    customerEmail: "meera.n@example.com",
    customerPhone: "+91 97654 32109",
    items: [
      {
        name: "Ayurvedic Hair Vitality Combo",
        sku: "OJ-CMB-VITAL-01",
        qty: 1,
        pricePaise: 420000,
        image: "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=200&q=80",
      },
    ],
    reason: "Quality Defect",
    customerNotes: "Texture of the cream was inconsistent.",
    uploadedImages: [],
    status: "completed",
    requestedDate: "2026-07-10 11:20",
    assignedStaff: "Ananya Sen",
    internalNotes: "Refund processed via Razorpay API.",
    timeline: [
      { title: "Return Requested", date: "2026-07-10 11:20" },
      { title: "Return Approved", date: "2026-07-10 14:00" },
      { title: "Item Received", date: "2026-07-13 10:10" },
      { title: "Refund Issued & Completed", date: "2026-07-14 16:00", note: "₹4,200 refunded to original payment method" },
    ],
    refundAmountPaise: 420000,
  },
];

export default function OrderReturnsAdminPage() {
  const api = useAdminApi();
  const { toast } = useToast();
  const [returnsList, setReturnsList] = useState<ReturnRecord[]>(INITIAL_RETURNS);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [reasonFilter, setReasonFilter] = useState<string>("all");
  const [selectedRecord, setSelectedRecord] = useState<ReturnRecord | null>(null);
  const [internalNoteInput, setInternalNoteInput] = useState("");

  const loadReturns = useCallback(async () => {
    const res = await api<{ items: ReturnApiItem[] }>("/api/admin/returns");
    if (res?.items && res.items.length > 0) {
      const mapped: ReturnRecord[] = res.items.map((i) => ({
        id: i.rmaId,
        orderNumber: i.orderNumber,
        customerName: i.customerName,
        customerEmail: i.customerEmail,
        customerPhone: i.customerPhone || "",
        items: i.items || [],
        reason: i.reason,
        customerNotes: i.customerNotes || "",
        uploadedImages: i.uploadedImages || [],
        status: i.status,
        requestedDate: i.createdAt
          ? new Date(i.createdAt).toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" })
          : i.requestedDate || "Recent",
        assignedStaff: i.assignedStaff || "Support Team",
        internalNotes: i.internalNotes || "",
        timeline: i.timeline || [],
        refundAmountPaise: i.refundAmountPaise || 0,
      }));
      setReturnsList(mapped);
    }
  }, [api]);

  useEffect(() => {
    void loadReturns();
  }, [loadReturns]);

  // Stats calculation
  const stats = useMemo(() => {
    const total = returnsList.length;
    const pending = returnsList.filter((r) => r.status === "pending").length;
    const received = returnsList.filter((r) => r.status === "received").length;
    const completed = returnsList.filter((r) => r.status === "completed").length;
    const totalValuePaise = returnsList.reduce((acc, r) => acc + r.refundAmountPaise, 0);

    return { total, pending, received, completed, totalValuePaise };
  }, [returnsList]);

  // Filtered List
  const filtered = useMemo(() => {
    return returnsList.filter((r) => {
      const q = search.toLowerCase().trim();
      const matchSearch =
        !q ||
        r.id.toLowerCase().includes(q) ||
        r.orderNumber.toLowerCase().includes(q) ||
        r.customerName.toLowerCase().includes(q) ||
        r.customerEmail.toLowerCase().includes(q);

      const matchStatus = statusFilter === "all" || r.status === statusFilter;
      const matchReason = reasonFilter === "all" || r.reason === reasonFilter;

      return matchSearch && matchStatus && matchReason;
    });
  }, [returnsList, search, statusFilter, reasonFilter]);

  // Actions
  function updateStatus(id: string, newStatus: ReturnRecord["status"], actionNote: string) {
    const now = new Date().toLocaleString("en-IN");
    setReturnsList((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          const updatedTimeline = [
            ...item.timeline,
            { title: actionNote, date: now, note: `Status updated to ${newStatus}` },
          ];
          return { ...item, status: newStatus, timeline: updatedTimeline };
        }
        return item;
      })
    );
    if (selectedRecord && selectedRecord.id === id) {
      setSelectedRecord((prev) =>
        prev ? { ...prev, status: newStatus, timeline: [...prev.timeline, { title: actionNote, date: now }] } : null
      );
    }
    toast(`Return ${id} status updated to ${newStatus.toUpperCase()}`);
  }

  function addNote(id: string) {
    if (!internalNoteInput.trim()) return;
    setReturnsList((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, internalNotes: `${item.internalNotes}\n[${new Date().toLocaleDateString()}] ${internalNoteInput}` }
          : item
      )
    );
    if (selectedRecord && selectedRecord.id === id) {
      setSelectedRecord((prev) =>
        prev
          ? {
              ...prev,
              internalNotes: `${prev.internalNotes}\n[${new Date().toLocaleDateString()}] ${internalNoteInput}`,
            }
          : null
      );
    }
    setInternalNoteInput("");
    toast("Internal staff note added.");
  }

  function generateRma(record: ReturnRecord) {
    toast(`Generated official RMA Shipping Label & Return Slip for ${record.id}`);
  }

  const section = "border border-oj-forest/15 bg-white/40 p-6 flex flex-col gap-4";
  const h2 = "font-display text-xl font-500 text-oj-forest";

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-3xl font-500 text-oj-forest">Returns (RMA) Management</h1>
        <p className="mt-1 font-body text-sm font-300 text-oj-ink/70">
          Process customer return merchandise authorizations (RMA), track returned items, and issue refunds.
        </p>
      </div>

      {/* Metrics Dashboard */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="border border-oj-forest/15 bg-white/40 p-4">
          <p className="font-body text-xs font-500 text-oj-ink/70">Total Return Requests</p>
          <p className="mt-1 font-display text-2xl font-600 text-oj-forest">{stats.total}</p>
          <p className="mt-1 font-body text-[11px] text-oj-ink/60">All time requests</p>
        </div>
        <div className="border border-oj-forest/15 bg-white/40 p-4">
          <p className="font-body text-xs font-500 text-oj-ink/70">Pending Approval</p>
          <p className="mt-1 font-display text-2xl font-600 text-amber-600">{stats.pending}</p>
          <p className="mt-1 font-body text-[11px] text-amber-700">Requires review</p>
        </div>
        <div className="border border-oj-forest/15 bg-white/40 p-4">
          <p className="font-body text-xs font-500 text-oj-ink/70">Items Received</p>
          <p className="mt-1 font-display text-2xl font-600 text-blue-700">{stats.received}</p>
          <p className="mt-1 font-body text-[11px] text-blue-800">Awaiting inspection</p>
        </div>
        <div className="border border-oj-forest/15 bg-white/40 p-4">
          <p className="font-body text-xs font-500 text-oj-ink/70">Completed Returns</p>
          <p className="mt-1 font-display text-2xl font-600 text-emerald-700">{stats.completed}</p>
          <p className="mt-1 font-body text-[11px] text-emerald-800">Refunded &amp; closed</p>
        </div>
        <div className="border border-oj-forest/15 bg-white/40 p-4">
          <p className="font-body text-xs font-500 text-oj-ink/70">Total Returned Value</p>
          <p className="mt-1 font-display text-2xl font-600 text-oj-forest">{formatPaise(stats.totalValuePaise)}</p>
          <p className="mt-1 font-body text-[11px] text-oj-ink/60">Across all RMAs</p>
        </div>
      </div>

      {/* Filters & Search Header */}
      <section className={section} aria-label="Returns List Controls">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            <div className="w-full sm:w-64">
              <AInput
                type="search"
                placeholder="Search RMA #, Order #, Customer..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by return status"
              className="rounded-md border border-oj-forest/20 bg-white/60 px-3 py-2 font-body text-sm text-oj-forest outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending Approval</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="received">Received</option>
              <option value="completed">Completed</option>
            </select>
            <select
              value={reasonFilter}
              onChange={(e) => setReasonFilter(e.target.value)}
              aria-label="Filter by return reason"
              className="rounded-md border border-oj-forest/20 bg-white/60 px-3 py-2 font-body text-sm text-oj-forest outline-none"
            >
              <option value="all">All Reasons</option>
              <option value="Damaged in Transit">Damaged in Transit</option>
              <option value="Wrong Item Received">Wrong Item Received</option>
              <option value="Changed Mind">Changed Mind</option>
              <option value="Quality Defect">Quality Defect</option>
            </select>
          </div>
          <p className="font-body text-xs text-oj-ink/70">
            Showing <span className="font-600 text-oj-forest">{filtered.length}</span> of {returnsList.length} returns
          </p>
        </div>

        {/* Returns Table */}
        <div className="overflow-x-auto mt-2">
          <table className="w-full text-left font-body text-sm">
            <thead>
              <tr className="border-b border-oj-forest/15">
                <th className="px-3 py-2 text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">RMA #</th>
                <th className="px-3 py-2 text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">Order #</th>
                <th className="px-3 py-2 text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">Customer</th>
                <th className="px-3 py-2 text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">Products</th>
                <th className="px-3 py-2 text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">Reason</th>
                <th className="px-3 py-2 text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">Status</th>
                <th className="px-3 py-2 text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">Requested Date</th>
                <th className="px-3 py-2 text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-oj-forest/10">
              {filtered.map((item) => (
                <tr key={item.id} className="hover:bg-oj-gold/5 transition-colors">
                  <td className="px-3 py-3 font-mono font-600 text-oj-forest">{item.id}</td>
                  <td className="px-3 py-3 font-mono text-oj-ink/80">
                    <Link href={`/admin/orders/${item.orderNumber}`} className="hover:text-oj-gold underline-offset-2 hover:underline">
                      {item.orderNumber}
                    </Link>
                  </td>
                  <td className="px-3 py-3">
                    <p className="font-600 text-oj-forest">{item.customerName}</p>
                    <p className="text-xs text-oj-ink/60">{item.customerEmail}</p>
                  </td>
                  <td className="px-3 py-3 max-w-xs truncate">
                    {item.items.map((i) => i.name).join(", ")}
                  </td>
                  <td className="px-3 py-3 text-oj-ink/80">{item.reason}</td>
                  <td className="px-3 py-3">
                    <StatusChip value={item.status} />
                  </td>
                  <td className="px-3 py-3 text-oj-ink/70 text-xs">{item.requestedDate}</td>
                  <td className="px-3 py-3 text-right">
                    <AButton tone="ghost" onClick={() => setSelectedRecord(item)}>
                      View Details
                    </AButton>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-3 py-8 text-center text-oj-ink/60">
                    No return requests match your criteria.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>

      {/* Return Details Modal / Drawer */}
      {selectedRecord ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto border border-oj-forest/20 bg-white p-6 shadow-2xl flex flex-col gap-6">
            <div className="flex items-center justify-between border-b border-oj-forest/15 pb-4">
              <div>
                <span className="font-mono text-xs font-700 text-oj-gold uppercase tracking-wider">
                  RMA Record Details
                </span>
                <h2 className="font-display text-2xl font-500 text-oj-forest">
                  {selectedRecord.id} ({selectedRecord.orderNumber})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                aria-label="Close RMA modal"
                className="text-xl font-body text-oj-forest/60 hover:text-oj-forest"
              >
                ✕
              </button>
            </div>

            {/* Quick Status Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-oj-forest/5 p-4 rounded">
              <div className="flex items-center gap-2">
                <span className="font-body text-xs font-600 text-oj-forest">Current Status:</span>
                <StatusChip value={selectedRecord.status} />
              </div>
              <div className="flex flex-wrap gap-2">
                {selectedRecord.status === "pending" ? (
                  <>
                    <AButton onClick={() => updateStatus(selectedRecord.id, "approved", "Return Approved")}>
                      Approve Return
                    </AButton>
                    <AButton tone="danger" onClick={() => updateStatus(selectedRecord.id, "rejected", "Return Rejected")}>
                      Reject
                    </AButton>
                  </>
                ) : null}
                {selectedRecord.status === "approved" ? (
                  <AButton onClick={() => updateStatus(selectedRecord.id, "received", "Package Received at Warehouse")}>
                    Mark as Received
                  </AButton>
                ) : null}
                {selectedRecord.status === "received" ? (
                  <AButton onClick={() => updateStatus(selectedRecord.id, "completed", "Refund Processed & Completed")}>
                    Complete Return &amp; Refund
                  </AButton>
                ) : null}
                <AButton tone="ghost" onClick={() => generateRma(selectedRecord)}>
                  🖨 Print RMA Label
                </AButton>
              </div>
            </div>

            {/* Customer & Order Grid */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="border border-oj-forest/10 bg-white/60 p-4">
                <h3 className="font-display text-base font-600 text-oj-forest mb-2">Customer Info</h3>
                <p className="font-body text-sm font-600 text-oj-forest">{selectedRecord.customerName}</p>
                <p className="font-body text-xs text-oj-ink/75">{selectedRecord.customerEmail}</p>
                <p className="font-body text-xs text-oj-ink/75">{selectedRecord.customerPhone}</p>
              </div>
              <div className="border border-oj-forest/10 bg-white/60 p-4">
                <h3 className="font-display text-base font-600 text-oj-forest mb-2">Return Info</h3>
                <p className="font-body text-xs text-oj-ink/75">
                  <span className="font-600 text-oj-forest">Reason:</span> {selectedRecord.reason}
                </p>
                <p className="font-body text-xs text-oj-ink/75">
                  <span className="font-600 text-oj-forest">Assigned Staff:</span> {selectedRecord.assignedStaff}
                </p>
                <p className="font-body text-xs text-oj-ink/75">
                  <span className="font-600 text-oj-forest">Refund Value:</span> {formatPaise(selectedRecord.refundAmountPaise)}
                </p>
              </div>
            </div>

            {/* Items Being Returned */}
            <div>
              <h3 className="font-display text-base font-600 text-oj-forest mb-2">Returned Items</h3>
              <div className="flex flex-col divide-y divide-oj-forest/10 border border-oj-forest/15">
                {selectedRecord.items.map((prod, idx) => (
                  <div key={idx} className="flex items-center gap-4 p-3">
                    <div
                      className="h-12 w-12 shrink-0 bg-cover bg-center rounded border border-oj-forest/10"
                      style={{ backgroundImage: `url('${prod.image}')` }}
                    />
                    <div className="flex-1">
                      <p className="font-body text-sm font-600 text-oj-forest">{prod.name}</p>
                      <p className="font-body text-xs text-oj-ink/60">SKU: {prod.sku} · Qty: {prod.qty}</p>
                    </div>
                    <span className="font-body text-sm font-600 text-oj-forest">
                      {formatPaise(prod.pricePaise * prod.qty)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Customer Statement & Photo Proof */}
            <div className="border border-oj-forest/10 bg-white/60 p-4 flex flex-col gap-2">
              <h3 className="font-display text-base font-600 text-oj-forest">Customer Notes &amp; Proof</h3>
              <p className="font-body text-xs text-oj-ink/80 italic">&ldquo;{selectedRecord.customerNotes}&rdquo;</p>
              {selectedRecord.uploadedImages.length > 0 ? (
                <div className="mt-2 flex gap-3">
                  {selectedRecord.uploadedImages.map((img, i) => (
                    <a key={i} href={img} target="_blank" rel="noreferrer" className="block border border-oj-forest/20 p-1 hover:border-oj-gold">
                      <div className="h-16 w-16 bg-cover bg-center" style={{ backgroundImage: `url('${img}')` }} />
                    </a>
                  ))}
                </div>
              ) : null}
            </div>

            {/* Internal Staff Notes */}
            <div className="border border-oj-forest/10 bg-white/60 p-4 flex flex-col gap-3">
              <h3 className="font-display text-base font-600 text-oj-forest">Internal Staff Notes</h3>
              <p className="font-body text-xs text-oj-ink/80 whitespace-pre-wrap">{selectedRecord.internalNotes}</p>
              <div className="flex gap-2">
                <AInput
                  placeholder="Add internal note..."
                  value={internalNoteInput}
                  onChange={(e) => setInternalNoteInput(e.target.value)}
                />
                <AButton onClick={() => addNote(selectedRecord.id)}>Add Note</AButton>
              </div>
            </div>

            {/* Timeline */}
            <div>
              <h3 className="font-display text-base font-600 text-oj-forest mb-2">Return Activity Timeline</h3>
              <div className="flex flex-col gap-2 border-l-2 border-oj-gold/40 pl-4 py-1">
                {selectedRecord.timeline.map((t, idx) => (
                  <div key={idx} className="flex flex-col">
                    <span className="font-body text-xs font-600 text-oj-forest">{t.title}</span>
                    <span className="font-body text-[11px] text-oj-ink/60">{t.date} {t.note ? `— ${t.note}` : ""}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
