"use client";

import { useState } from "react";
import { FormAlert, SubmitButton, TextField } from "@/components/auth/FormControls";

interface TrackResult {
  orderNumber: string;
  status: string;
  placedAt: string;
  shippingMethod: string | null;
  etaDaysMin: number | null;
  etaDaysMax: number | null;
  trackingNumber: string | null;
  trackingUrl: string | null;
  items: { name: string; variantLabel: string; quantity: number }[];
  history: { status: string; note: string | null; at: string }[];
}

const STATUS_LABELS: Record<string, string> = {
  pending: "Awaiting payment",
  payment_failed: "Payment failed",
  paid: "Payment received",
  processing: "Being prepared",
  shipped: "On its way",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

export function TrackOrderView() {
  const [orderNumber, setOrderNumber] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<TrackResult | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setResult(null);
    setPending(true);
    try {
      const res = await fetch("/api/orders/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderNumber: orderNumber.trim().toUpperCase(), email: email.trim() }),
      });
      const body = (await res.json()) as TrackResult & { error?: { message: string } };
      if (res.ok) setResult(body);
      else setError(body.error?.message ?? "We couldn't find that order.");
    } catch {
      setError("We couldn't look that up just now. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-8">
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5 rounded-[2px] border border-oj-taupe/40 bg-white p-8">
        {error ? <FormAlert tone="error">{error}</FormAlert> : null}
        <TextField
          label="Order number"
          name="orderNumber"
          value={orderNumber}
          onChange={setOrderNumber}
          placeholder="OJ-2026-000123"
        />
        <TextField
          label="Email used at checkout"
          name="email"
          type="email"
          value={email}
          onChange={setEmail}
          autoComplete="email"
        />
        <SubmitButton pending={pending}>Track order</SubmitButton>
      </form>

      {result ? (
        <section aria-label="Order status" className="rounded-[2px] border border-oj-taupe/40 bg-white p-8">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="font-display text-[26px] font-400 leading-tight text-oj-forest">{result.orderNumber}</h2>
            <span className="rounded-full border border-oj-gold/50 px-3.5 py-1.5 font-body text-[11px] font-600 uppercase tracking-[0.18em] text-oj-gold-text">
              {STATUS_LABELS[result.status] ?? result.status}
            </span>
          </div>
          <p className="mt-2 font-body text-xs text-oj-muted">
            Placed {new Date(result.placedAt).toLocaleDateString("en-IN", { dateStyle: "long" })}
            {result.shippingMethod ? ` · ${result.shippingMethod} shipping` : ""}
            {result.etaDaysMin !== null ? ` · ${result.etaDaysMin}–${result.etaDaysMax} days in transit` : ""}
          </p>
          {result.trackingNumber ? (
            <p className="mt-2 font-body text-sm text-oj-ink">
              Courier reference:{" "}
              {result.trackingUrl ? (
                <a href={result.trackingUrl} target="_blank" rel="noopener noreferrer" className="text-oj-gold-text underline underline-offset-4">
                  {result.trackingNumber}
                </a>
              ) : (
                result.trackingNumber
              )}
            </p>
          ) : null}

          <ul className="mt-6 border-t border-oj-taupe/40 pt-5">
            {result.items.map((item, i) => (
              <li key={i} className="font-body text-sm text-oj-ink">
                {item.name} · {item.variantLabel} × {item.quantity}
              </li>
            ))}
          </ul>

          <h3 className="mt-8 font-body text-[11px] font-700 uppercase tracking-[0.28em] text-oj-gold-text">
            The journey so far
          </h3>
          <ol className="mt-4 flex flex-col gap-4 border-l border-oj-taupe/40 pl-5">
            {[...result.history].reverse().map((h, i) => (
              <li key={i} className="relative">
                <span aria-hidden="true" className="absolute -left-[26px] top-1.5 h-2.5 w-2.5 rounded-full border border-oj-gold bg-oj-cream" />
                <p className="font-body text-sm font-600 text-oj-forest">
                  {STATUS_LABELS[h.status] ?? h.status}
                </p>
                <p className="font-body text-xs text-oj-muted">
                  {new Date(h.at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                  {h.note ? ` — ${h.note}` : ""}
                </p>
              </li>
            ))}
          </ol>
        </section>
      ) : null}
    </div>
  );
}
