"use client";

import { useEffect, useState } from "react";
import { ResourceManager } from "@/components/admin/ResourceManager";
import { AField, AInput, ASelect, AToggle, Money, RupeeInput, StatusChip, useAdminApi } from "@/components/admin/kit";
import { formatPaise } from "@/lib/money";

interface CouponReportRow {
  code: string;
  uses: number;
  discountPaise: number;
  revenuePaise: number;
}

function RevenueByCoupon() {
  const api = useAdminApi();
  const [rows, setRows] = useState<CouponReportRow[]>([]);

  useEffect(() => {
    void (async () => {
      const data = await api<{ couponReport: CouponReportRow[] }>("/api/admin/analytics?days=365");
      if (data) setRows(data.couponReport);
    })();
  }, [api]);

  if (rows.length === 0) return null;
  return (
    <section aria-label="Revenue by coupon" className="border border-oj-forest/15 bg-white/40 p-6">
      <h2 className="mb-4 font-display text-xl font-500 text-oj-forest">Revenue by coupon (12 months)</h2>
      <table className="w-full text-left">
        <thead>
          <tr className="border-b border-oj-forest/15">
            {["Code", "Orders", "Discount given", "Revenue carried"].map((h) => (
              <th key={h} className="px-3 py-2 font-body text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/60">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.code} className="border-b border-oj-forest/10 last:border-0">
              <td className="px-3 py-2 font-body text-sm font-600 text-oj-forest">{r.code}</td>
              <td className="px-3 py-2 font-body text-sm">{r.uses}</td>
              <td className="px-3 py-2 font-body text-sm text-oj-gold">− {formatPaise(r.discountPaise)}</td>
              <td className="px-3 py-2 font-body text-sm">{formatPaise(r.revenuePaise)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

export default function CouponsAdminPage() {
  return (
    <div className="flex flex-col gap-10">
      <ResourceManager
        resource="coupons"
        title="Coupons"
        singular="Coupon"
        intro="Surgical discounting: loyalty perks, first orders, birthdays — never banner noise."
        columns={[
          { key: "code", label: "Code" },
          {
            key: "type",
            label: "Value",
            render: (d) =>
              d.type === "percent"
                ? `${(d.percentBps ?? 0) / 100}%`
                : d.type === "flat"
                  ? formatPaise(d.amountPaise ?? 0)
                  : "Free shipping",
          },
          { key: "timesRedeemed", label: "Used" },
          {
            key: "active",
            label: "Status",
            render: (d) => <StatusChip value={d.active ? "active" : "inactive"} />,
          },
        ]}
        emptyDoc={() => ({
          code: "",
          description: "",
          type: "percent",
          percentBps: 1000,
          amountPaise: null,
          minSubtotalPaise: 0,
          maxDiscountPaise: null,
          usageLimitTotal: null,
          usageLimitPerUser: null,
          eligibleTiers: [],
          active: true,
        })}
        renderForm={(doc, set) => (
          <>
            <div className="grid grid-cols-2 gap-4">
              <AField label="Code">
                <AInput value={doc.code ?? ""} onChange={(e) => set({ code: e.target.value.toUpperCase() })} />
              </AField>
              <AField label="Type">
                <ASelect value={doc.type ?? "percent"} onChange={(e) => set({ type: e.target.value })}>
                  <option value="percent">Percent off</option>
                  <option value="flat">Flat amount off</option>
                  <option value="free_shipping">Free shipping</option>
                </ASelect>
              </AField>
            </div>
            <AField label="Description (internal)">
              <AInput value={doc.description ?? ""} onChange={(e) => set({ description: e.target.value })} />
            </AField>
            {doc.type === "percent" ? (
              <div className="grid grid-cols-2 gap-4">
                <AField label="Percent off" hint="e.g. 10 = 10%">
                  <AInput
                    type="number"
                    value={(doc.percentBps ?? 0) / 100}
                    onChange={(e) => set({ percentBps: Math.round(Number(e.target.value) * 100) })}
                  />
                </AField>
                <AField label="Cap (₹, optional)">
                  <RupeeInput valuePaise={doc.maxDiscountPaise} onChange={(v) => set({ maxDiscountPaise: v })} />
                </AField>
              </div>
            ) : null}
            {doc.type === "flat" ? (
              <AField label="Amount off (₹)">
                <RupeeInput valuePaise={doc.amountPaise} onChange={(v) => set({ amountPaise: v })} />
              </AField>
            ) : null}
            <div className="grid grid-cols-3 gap-4">
              <AField label="Min cart (₹)">
                <RupeeInput valuePaise={doc.minSubtotalPaise ?? 0} onChange={(v) => set({ minSubtotalPaise: v ?? 0 })} />
              </AField>
              <AField label="Total uses (blank = ∞)">
                <AInput
                  type="number"
                  value={doc.usageLimitTotal ?? ""}
                  onChange={(e) => set({ usageLimitTotal: e.target.value === "" ? null : Number(e.target.value) })}
                />
              </AField>
              <AField label="Per customer (blank = ∞)">
                <AInput
                  type="number"
                  value={doc.usageLimitPerUser ?? ""}
                  onChange={(e) => set({ usageLimitPerUser: e.target.value === "" ? null : Number(e.target.value) })}
                />
              </AField>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <AField label="Starts (optional)">
                <AInput
                  type="date"
                  value={doc.startsAt ? String(doc.startsAt).slice(0, 10) : ""}
                  onChange={(e) => set({ startsAt: e.target.value || null })}
                />
              </AField>
              <AField label="Ends (optional)">
                <AInput
                  type="date"
                  value={doc.endsAt ? String(doc.endsAt).slice(0, 10) : ""}
                  onChange={(e) => set({ endsAt: e.target.value || null })}
                />
              </AField>
            </div>
            <AField label="Tier restriction" hint="Leave empty for everyone; else e.g. luminary">
              <AInput
                value={(doc.eligibleTiers ?? []).join(", ")}
                onChange={(e) =>
                  set({ eligibleTiers: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })
                }
              />
            </AField>
            <AToggle label="Active" checked={Boolean(doc.active)} onChange={(v) => set({ active: v })} />
            {doc.timesRedeemed ? (
              <p className="font-body text-xs text-oj-ink/55">
                Redeemed {doc.timesRedeemed} time{doc.timesRedeemed === 1 ? "" : "s"} so far — worth{" "}
                <Money paise={doc.amountPaise ?? 0} /> each at most.
              </p>
            ) : null}
          </>
        )}
        toPayload={(doc) => ({
          code: doc.code,
          description: doc.description ?? "",
          type: doc.type,
          percentBps: doc.type === "percent" ? doc.percentBps : null,
          amountPaise: doc.type === "flat" ? doc.amountPaise : null,
          minSubtotalPaise: doc.minSubtotalPaise ?? 0,
          maxDiscountPaise: doc.maxDiscountPaise ?? null,
          usageLimitTotal: doc.usageLimitTotal ?? null,
          usageLimitPerUser: doc.usageLimitPerUser ?? null,
          startsAt: doc.startsAt || null,
          endsAt: doc.endsAt || null,
          eligibleTiers: doc.eligibleTiers ?? [],
          active: Boolean(doc.active),
        })}
      />
      <RevenueByCoupon />
    </div>
  );
}
