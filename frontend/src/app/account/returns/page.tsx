import type { Metadata } from "next";
import Link from "next/link";
import { Types } from "mongoose";
import { requireUser } from "@/lib/auth/session";
import { connectDb } from "@backend/lib/db";
import { formatPaise } from "@/lib/money";
import { ReturnRequestModel } from "@backend/models";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Returns & Refunds | OJAS",
  robots: { index: false, follow: false },
};

const STATUS_BADGES: Record<string, { label: string; color: string }> = {
  pending: { label: "Pending Review", color: "bg-amber-100 text-amber-800 border-amber-300" },
  approved: { label: "Return Approved", color: "bg-blue-100 text-blue-800 border-blue-300" },
  rejected: { label: "Return Rejected", color: "bg-red-100 text-red-800 border-red-300" },
  received: { label: "Item Received", color: "bg-purple-100 text-purple-800 border-purple-300" },
  completed: { label: "Refund Processed", color: "bg-emerald-100 text-emerald-800 border-emerald-300" },
};

export default async function AccountReturnsPage() {
  const user = await requireUser("/account/returns");
  await connectDb();

  const returns = await ReturnRequestModel.find({ userId: new Types.ObjectId(user.id) })
    .sort({ createdAt: -1 })
    .lean();

  return (
    <main className="min-h-screen bg-oj-cream px-5 py-16 sm:px-8 lg:py-24">
      <div className="mx-auto flex max-w-3xl flex-col gap-10">
        <header>
          <p className="font-body text-[10.5px] font-600 uppercase tracking-[0.42em] text-oj-gold-text">
            Your account
          </p>
          <h1 className="mt-3 font-display text-[clamp(34px,4.5vw,52px)] font-400 leading-[1.05] text-oj-forest">Returns &amp; Refunds</h1>
          <Link
            href="/account"
            className="mt-3 inline-block font-body text-[11px] font-600 uppercase tracking-[0.18em] text-oj-muted oj-link transition-colors hover:text-oj-gold-text"
          >
            ← Back to account
          </Link>
        </header>

        {returns.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center gap-4 rounded-[2px] border border-oj-taupe/40 bg-white p-12">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-oj-sand/60 text-3xl">
              🔄
            </div>
            <div>
              <h2 className="font-display text-[26px] font-400 leading-tight text-oj-forest">No Return Requests Found</h2>
              <p className="mt-1 font-body text-sm text-oj-muted max-w-md mx-auto">
                You currently have no active or historical return requests. Return requests for eligible delivered orders can be initiated directly from your Order History.
              </p>
            </div>
            <Link
              href="/account/orders"
              className="mt-2 oj-wipe rounded-[2px] border border-oj-forest bg-oj-forest font-body text-[11px] font-600 uppercase tracking-[0.26em] text-oj-cream px-7 py-3.5"
            >
              View Order History
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            {returns.map((item) => {
              const badge = STATUS_BADGES[item.status] || { label: item.status, color: "bg-gray-100 text-gray-800" };
              return (
                <div key={item._id.toString()} className="rounded-[2px] border border-oj-taupe/40 bg-white p-6 flex flex-col gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-oj-taupe/40 pb-4">
                    <div>
                      <span className="font-mono text-xs font-700 text-oj-gold-text uppercase tracking-wider">
                        {item.rmaId}
                      </span>
                      <h2 className="font-body text-base font-600 text-oj-forest">
                        Order #{item.orderNumber}
                      </h2>
                      <p className="font-body text-xs text-oj-muted">
                        Requested on {new Date(item.createdAt).toLocaleDateString("en-IN", { dateStyle: "medium" })}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className={`border px-3 py-1 font-body text-[11px] font-600 uppercase tracking-[0.14em] rounded-full ${badge.color}`}>
                        {badge.label}
                      </span>
                      <span className="font-body text-sm font-600 text-oj-forest">
                        Refund: {formatPaise(item.refundAmountPaise)}
                      </span>
                    </div>
                  </div>

                  {/* Return details */}
                  <div className="grid gap-4 sm:grid-cols-2 font-body text-sm">
                    <div>
                      <p className="font-600 text-oj-forest text-xs uppercase tracking-wider mb-1">Return Reason</p>
                      <p className="text-oj-ink">{item.reason}</p>
                    </div>
                    {item.customerNotes ? (
                      <div>
                        <p className="font-600 text-oj-forest text-xs uppercase tracking-wider mb-1">Customer Comments</p>
                        <p className="text-oj-ink">{item.customerNotes}</p>
                      </div>
                    ) : null}
                  </div>

                  {/* Items being returned */}
                  <div className="flex flex-col gap-2">
                    <p className="font-600 text-oj-forest text-xs uppercase tracking-wider">Items Being Returned:</p>
                    <ul className="divide-y divide-oj-taupe/40 rounded-[2px] border border-oj-taupe/40 bg-white p-3 rounded-[2px]">
                      {item.items.map((prod, idx) => (
                        <li key={idx} className="py-2 flex items-center justify-between gap-4 font-body text-xs">
                          <span className="text-oj-forest font-500">
                            {prod.name} × {prod.qty}
                          </span>
                          <span className="text-oj-muted font-mono">{formatPaise(prod.pricePaise * prod.qty)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Timeline tracking */}
                  {item.timeline && item.timeline.length > 0 ? (
                    <div className="border-t border-oj-taupe/40 pt-3">
                      <p className="font-600 text-oj-forest text-xs uppercase tracking-wider mb-2">Status Timeline:</p>
                      <ul className="flex flex-col gap-2 font-body text-xs text-oj-muted">
                        {item.timeline.map((step, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="text-oj-gold-text font-bold">✓</span>
                            <div>
                              <span className="font-600 text-oj-forest">{step.title}</span>
                              <span className="text-oj-muted font-mono ml-2">({step.date})</span>
                              {step.note ? <p className="text-oj-muted mt-0.5">{step.note}</p> : null}
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
