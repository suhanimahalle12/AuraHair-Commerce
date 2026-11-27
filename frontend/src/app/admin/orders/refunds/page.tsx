"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AButton, AField, AInput, ATextArea, RupeeInput, StatusChip } from "@/components/admin/kit";
import { useToast } from "@/components/ui/ToastProvider";
import { formatPaise } from "@/lib/money";

interface RefundRecord {
  id: string; // Refund ID e.g. REF-2026-8802
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  orderTotalPaise: number;
  refundAmountPaise: number;
  paymentMethod: "Razorpay" | "Stripe" | "Cash on Delivery" | "Store Credit";
  gatewayTxnId: string;
  status: "pending" | "processing" | "completed" | "failed" | "cancelled";
  refundType: "Full" | "Partial";
  refundDate: string;
  reason: string;
  notes: string;
  restockItems: boolean;
  notifyCustomer: boolean;
  timeline: { title: string; date: string; note?: string }[];
}

const INITIAL_REFUNDS: RefundRecord[] = [
  {
    id: "REF-2026-8802",
    orderNumber: "OJ-2026-000104",
    customerName: "Asha Rao",
    customerEmail: "asha.rao@example.com",
    orderTotalPaise: 441000,
    refundAmountPaise: 245000,
    paymentMethod: "Razorpay",
    gatewayTxnId: "pay_Rzp982147291",
    status: "pending",
    refundType: "Partial",
    refundDate: "2026-07-24 15:00",
    reason: "Damaged Product Return (RMA-2026-0041)",
    notes: "Approved return for damaged bottle. Refunding ₹2,450 to original Razorpay payment.",
    restockItems: false,
    notifyCustomer: true,
    timeline: [
      { title: "Refund Requested via Return Approval", date: "2026-07-24 15:00" },
    ],
  },
  {
    id: "REF-2026-8801",
    orderNumber: "OJ-2026-000095",
    customerName: "Siddharth Malhotra",
    customerEmail: "siddharth.m@example.com",
    orderTotalPaise: 350000,
    refundAmountPaise: 350000,
    paymentMethod: "Stripe",
    gatewayTxnId: "ch_3M892x00192841",
    status: "completed",
    refundType: "Full",
    refundDate: "2026-07-21 11:30",
    reason: "Order Cancellation Before Dispatch",
    notes: "Customer cancelled order within 1 hour. Full refund initiated via Stripe API.",
    restockItems: true,
    notifyCustomer: true,
    timeline: [
      { title: "Refund Initiated", date: "2026-07-21 11:30" },
      { title: "Stripe Refund Settled", date: "2026-07-21 11:32", note: "Txn # re_3M892x991" },
    ],
  },
  {
    id: "REF-2026-8798",
    orderNumber: "OJ-2026-000078",
    customerName: "Neha Gupta",
    customerEmail: "neha.g@example.com",
    orderTotalPaise: 185000,
    refundAmountPaise: 185000,
    paymentMethod: "Cash on Delivery",
    gatewayTxnId: "COD-PAY-0078",
    status: "completed",
    refundType: "Full",
    refundDate: "2026-07-15 14:20",
    reason: "Customer Return (RMA-2026-0022)",
    notes: "COD return refunded via NEFT Bank Transfer.",
    restockItems: true,
    notifyCustomer: true,
    timeline: [
      { title: "COD Return Received", date: "2026-07-15 10:00" },
      { title: "Bank Transfer Processed", date: "2026-07-15 14:20", note: "Ref # UTR-987216521" },
    ],
  },
  {
    id: "REF-2026-8790",
    orderNumber: "OJ-2026-000054",
    customerName: "Karan Patel",
    customerEmail: "karan.p@example.com",
    orderTotalPaise: 290000,
    refundAmountPaise: 145000,
    paymentMethod: "Razorpay",
    gatewayTxnId: "pay_Rzp123456789",
    status: "completed",
    refundType: "Partial",
    refundDate: "2026-07-08 09:45",
    reason: "Out of Stock Item Adjustment",
    notes: "One item out of stock, partial refund issued.",
    restockItems: false,
    notifyCustomer: true,
    timeline: [
      { title: "Partial Refund Created", date: "2026-07-08 09:45" },
      { title: "Razorpay Refund Completed", date: "2026-07-08 09:46" },
    ],
  },
];

export default function OrderRefundsAdminPage() {
  const { toast } = useToast();
  const [refundsList, setRefundsList] = useState<RefundRecord[]>(INITIAL_REFUNDS);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [methodFilter, setMethodFilter] = useState<string>("all");
  const [selectedRefund, setSelectedRefund] = useState<RefundRecord | null>(null);
  const [customRefundPaise, setCustomRefundPaise] = useState<number>(0);
  const [processing, setProcessing] = useState(false);

  // Stats calculation
  const stats = useMemo(() => {
    const totalCount = refundsList.length;
    const pendingCount = refundsList.filter((r) => r.status === "pending" || r.status === "processing").length;
    const totalRefundedPaise = refundsList
      .filter((r) => r.status === "completed")
      .reduce((acc, r) => acc + r.refundAmountPaise, 0);

    const fullCount = refundsList.filter((r) => r.refundType === "Full").length;
    const partialCount = refundsList.filter((r) => r.refundType === "Partial").length;

    return { totalCount, pendingCount, totalRefundedPaise, fullCount, partialCount };
  }, [refundsList]);

  // Filtered list
  const filtered = useMemo(() => {
    return refundsList.filter((r) => {
      const q = search.toLowerCase().trim();
      const matchSearch =
        !q ||
        r.id.toLowerCase().includes(q) ||
        r.orderNumber.toLowerCase().includes(q) ||
        r.customerName.toLowerCase().includes(q) ||
        r.customerEmail.toLowerCase().includes(q) ||
        r.gatewayTxnId.toLowerCase().includes(q);

      const matchStatus = statusFilter === "all" || r.status === statusFilter;
      const matchMethod = methodFilter === "all" || r.paymentMethod === methodFilter;

      return matchSearch && matchStatus && matchMethod;
    });
  }, [refundsList, search, statusFilter, methodFilter]);

  function handleProcessRefund(record: RefundRecord) {
    setProcessing(true);
    setTimeout(() => {
      const now = new Date().toLocaleString("en-IN");
      const amountToRefund = customRefundPaise || record.refundAmountPaise;

      setRefundsList((prev) =>
        prev.map((r) => {
          if (r.id === record.id) {
            return {
              ...r,
              status: "completed",
              refundAmountPaise: amountToRefund,
              timeline: [
                ...r.timeline,
                { title: "Refund Successfully Settled", date: now, note: `Processed ${formatPaise(amountToRefund)}` },
              ],
            };
          }
          return r;
        })
      );
      setProcessing(false);
      setSelectedRefund(null);
      toast(`Refund ${record.id} of ${formatPaise(amountToRefund)} successfully processed!`);
    }, 700);
  }

  function handleCancelRefund(record: RefundRecord) {
    const now = new Date().toLocaleString("en-IN");
    setRefundsList((prev) =>
      prev.map((r) =>
        r.id === record.id
          ? {
              ...r,
              status: "cancelled",
              timeline: [...r.timeline, { title: "Refund Cancelled by Admin", date: now }],
            }
          : r
      )
    );
    setSelectedRefund(null);
    toast(`Refund ${record.id} cancelled.`);
  }

  const section = "border border-oj-forest/15 bg-white/40 p-6 flex flex-col gap-4";
  const h2 = "font-display text-xl font-500 text-oj-forest";

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-3xl font-500 text-oj-forest">Refund Management</h1>
        <p className="mt-1 font-body text-sm font-300 text-oj-ink/70">
          Manage full &amp; partial customer order refunds, gateway transactions (Razorpay / Stripe), and refund logs.
        </p>
      </div>

      {/* Metrics Dashboard */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="border border-oj-forest/15 bg-white/40 p-4">
          <p className="font-body text-xs font-500 text-oj-ink/70">Total Refunds Processed</p>
          <p className="mt-1 font-display text-2xl font-600 text-oj-forest">{stats.totalCount}</p>
          <p className="mt-1 font-body text-[11px] text-oj-ink/60">Historical total</p>
        </div>
        <div className="border border-oj-forest/15 bg-white/40 p-4">
          <p className="font-body text-xs font-500 text-oj-ink/70">Pending Requests</p>
          <p className="mt-1 font-display text-2xl font-600 text-amber-600">{stats.pendingCount}</p>
          <p className="mt-1 font-body text-[11px] text-amber-700">Awaiting processing</p>
        </div>
        <div className="border border-oj-forest/15 bg-white/40 p-4">
          <p className="font-body text-xs font-500 text-oj-ink/70">Total Amount Refunded</p>
          <p className="mt-1 font-display text-2xl font-600 text-oj-forest">{formatPaise(stats.totalRefundedPaise)}</p>
          <p className="mt-1 font-body text-[11px] text-emerald-700">Settled via gateways</p>
        </div>
        <div className="border border-oj-forest/15 bg-white/40 p-4">
          <p className="font-body text-xs font-500 text-oj-ink/70">Full Refunds</p>
          <p className="mt-1 font-display text-2xl font-600 text-oj-forest">{stats.fullCount}</p>
          <p className="mt-1 font-body text-[11px] text-oj-ink/60">Entire order value</p>
        </div>
        <div className="border border-oj-forest/15 bg-white/40 p-4">
          <p className="font-body text-xs font-500 text-oj-ink/70">Partial Refunds</p>
          <p className="mt-1 font-display text-2xl font-600 text-oj-forest">{stats.partialCount}</p>
          <p className="mt-1 font-body text-[11px] text-oj-ink/60">Adjustments / returns</p>
        </div>
      </div>

      {/* Filters & Search Header */}
      <section className={section} aria-label="Refund List Controls">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            <div className="w-full sm:w-64">
              <AInput
                type="search"
                placeholder="Search Refund #, Order #, Txn ID..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by refund status"
              className="rounded-md border border-oj-forest/20 bg-white/60 px-3 py-2 font-body text-sm text-oj-forest outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
            <select
              value={methodFilter}
              onChange={(e) => setMethodFilter(e.target.value)}
              aria-label="Filter by payment method"
              className="rounded-md border border-oj-forest/20 bg-white/60 px-3 py-2 font-body text-sm text-oj-forest outline-none"
            >
              <option value="all">All Payment Gateways</option>
              <option value="Razorpay">Razorpay</option>
              <option value="Stripe">Stripe</option>
              <option value="Cash on Delivery">Cash on Delivery</option>
            </select>
          </div>
          <p className="font-body text-xs text-oj-ink/70">
            Showing <span className="font-600 text-oj-forest">{filtered.length}</span> of {refundsList.length} refunds
          </p>
        </div>

        {/* Refunds Table */}
        <div className="overflow-x-auto mt-2">
          <table className="w-full text-left font-body text-sm">
            <thead>
              <tr className="border-b border-oj-forest/15">
                <th className="px-3 py-2 text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">Refund ID</th>
                <th className="px-3 py-2 text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">Order #</th>
                <th className="px-3 py-2 text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">Customer</th>
                <th className="px-3 py-2 text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">Amount</th>
                <th className="px-3 py-2 text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">Type</th>
                <th className="px-3 py-2 text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">Gateway</th>
                <th className="px-3 py-2 text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">Status</th>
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
                  <td className="px-3 py-3 font-600 text-oj-forest font-mono">
                    {formatPaise(item.refundAmountPaise)}
                  </td>
                  <td className="px-3 py-3">
                    <span className="rounded bg-oj-gold/15 px-2 py-0.5 font-body text-[10px] font-700 text-oj-forest">
                      {item.refundType}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-oj-ink/80 text-xs">{item.paymentMethod}</td>
                  <td className="px-3 py-3">
                    <StatusChip value={item.status} />
                  </td>
                  <td className="px-3 py-3 text-right">
                    <AButton
                      tone="ghost"
                      onClick={() => {
                        setSelectedRefund(item);
                        setCustomRefundPaise(item.refundAmountPaise);
                      }}
                    >
                      View Details
                    </AButton>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-3 py-8 text-center text-oj-ink/60">
                    No refund records match your search.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>

      {/* Refund Details Modal / Drawer */}
      {selectedRefund ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto border border-oj-forest/20 bg-white p-6 shadow-2xl flex flex-col gap-6">
            <div className="flex items-center justify-between border-b border-oj-forest/15 pb-4">
              <div>
                <span className="font-mono text-xs font-700 text-oj-gold uppercase tracking-wider">
                  Refund Processing Details
                </span>
                <h2 className="font-display text-2xl font-500 text-oj-forest">
                  {selectedRefund.id} ({selectedRefund.orderNumber})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRefund(null)}
                aria-label="Close Refund Modal"
                className="text-xl font-body text-oj-forest/60 hover:text-oj-forest"
              >
                ✕
              </button>
            </div>

            {/* Status & Gateway Summary */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="border border-oj-forest/10 bg-white/60 p-4">
                <h3 className="font-display text-base font-600 text-oj-forest mb-2">Order &amp; Customer</h3>
                <p className="font-body text-sm font-600 text-oj-forest">{selectedRefund.customerName}</p>
                <p className="font-body text-xs text-oj-ink/75">{selectedRefund.customerEmail}</p>
                <p className="font-body text-xs text-oj-ink/75 mt-1">
                  <span className="font-600 text-oj-forest">Order Total Paid:</span> {formatPaise(selectedRefund.orderTotalPaise)}
                </p>
              </div>
              <div className="border border-oj-forest/10 bg-white/60 p-4">
                <h3 className="font-display text-base font-600 text-oj-forest mb-2">Payment Details</h3>
                <p className="font-body text-xs text-oj-ink/75">
                  <span className="font-600 text-oj-forest">Gateway:</span> {selectedRefund.paymentMethod}
                </p>
                <p className="font-body text-xs text-oj-ink/75">
                  <span className="font-600 text-oj-forest">Txn ID:</span> {selectedRefund.gatewayTxnId}
                </p>
                <div className="mt-2 flex items-center gap-2">
                  <span className="font-body text-xs font-600 text-oj-forest">Status:</span>
                  <StatusChip value={selectedRefund.status} />
                </div>
              </div>
            </div>

            {/* Refund Amount Configuration */}
            <div className="border border-oj-forest/15 bg-white/60 p-4 flex flex-col gap-4">
              <h3 className="font-display text-base font-600 text-oj-forest">Refund Amount Breakdown</h3>
              <div className="grid gap-4 sm:grid-cols-2 items-end">
                <AField label="Refund Amount (₹)">
                  <RupeeInput
                    valuePaise={customRefundPaise}
                    onChange={(v) => setCustomRefundPaise(v ?? 0)}
                  />
                </AField>
                <div className="flex items-center gap-2 pb-2">
                  <span className="font-body text-xs text-oj-ink/70">
                    Type: <span className="font-600 text-oj-forest">{customRefundPaise >= selectedRefund.orderTotalPaise ? "Full Refund" : "Partial Refund"}</span>
                  </span>
                </div>
              </div>

              <AField label="Reason for Refund">
                <AInput value={selectedRefund.reason} readOnly disabled />
              </AField>

              <AField label="Internal Notes">
                <ATextArea rows={2} value={selectedRefund.notes} readOnly disabled />
              </AField>
            </div>

            {/* Action Buttons */}
            {selectedRefund.status === "pending" ? (
              <div className="flex items-center justify-between border-t border-oj-forest/15 pt-4">
                <AButton tone="danger" onClick={() => handleCancelRefund(selectedRefund)}>
                  Cancel Refund Request
                </AButton>
                <AButton onClick={() => handleProcessRefund(selectedRefund)} disabled={processing}>
                  {processing ? "Processing Gateway Refund…" : `Process Refund of ${formatPaise(customRefundPaise)}`}
                </AButton>
              </div>
            ) : null}

            {/* Timeline */}
            <div>
              <h3 className="font-display text-base font-600 text-oj-forest mb-2">Refund History Timeline</h3>
              <div className="flex flex-col gap-2 border-l-2 border-oj-gold/40 pl-4 py-1">
                {selectedRefund.timeline.map((t, idx) => (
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
