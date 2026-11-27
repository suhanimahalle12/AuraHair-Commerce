"use client";

import { useState } from "react";
import Link from "next/link";
import { formatPaise } from "@/lib/money";

export default function AccountGiftCardsPage() {
  const [code, setCode] = useState("");
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<{
    valid: boolean;
    code?: string;
    remainingBalancePaise?: number;
    initialValuePaise?: number;
    error?: string;
  } | null>(null);

  async function handleCheck(e: React.FormEvent) {
    e.preventDefault();
    if (!code.trim()) return;
    setChecking(true);
    setResult(null);

    try {
      const res = await fetch("/api/checkout/gift-card/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: code.trim() }),
      });
      const data = await res.json();
      setChecking(false);

      if (!res.ok || !data.valid) {
        setResult({ valid: false, error: data.error?.message || "Invalid Gift Card" });
      } else {
        setResult({
          valid: true,
          code: data.code,
          remainingBalancePaise: data.remainingBalancePaise,
          initialValuePaise: data.initialValuePaise,
        });
      }
    } catch {
      setChecking(false);
      setResult({ valid: false, error: "Unable to check gift card right now." });
    }
  }

  return (
    <main className="min-h-screen bg-oj-cream px-5 py-16 sm:px-8 lg:py-24">
      <div className="mx-auto flex max-w-3xl flex-col gap-10">
        <header>
          <p className="font-body text-[10.5px] font-600 uppercase tracking-[0.42em] text-oj-gold-text">
            Your account
          </p>
          <h1 className="mt-3 font-display text-[clamp(34px,4.5vw,52px)] font-400 leading-[1.05] text-oj-forest">Gift Cards</h1>
          <Link
            href="/account"
            className="mt-3 inline-block font-body text-[11px] font-600 uppercase tracking-[0.18em] text-oj-muted oj-link transition-colors hover:text-oj-gold-text"
          >
            ← Back to account
          </Link>
        </header>

        {/* Check Gift Card Balance Box */}
        <section className="rounded-[2px] border border-oj-taupe/40 bg-white p-8 flex flex-col gap-5">
          <div>
            <h2 className="font-display text-[26px] font-400 leading-tight text-oj-forest">Check Gift Card Balance</h2>
            <p className="mt-1 font-body text-sm text-oj-muted">
              Enter your 16-character OJAS Gift Card code to check available balance or apply it at checkout.
            </p>
          </div>

          <form onSubmit={handleCheck} className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="e.g. OJAS-GC-7788-9900"
              className="flex-1 rounded-[2px] border border-oj-taupe/60 bg-white px-4 py-3.5 font-mono text-sm uppercase tracking-[0.12em] text-oj-forest outline-none transition-[border-color,box-shadow] duration-300 hover:border-oj-taupe focus:border-oj-gold focus:shadow-[0_0_0_3px_rgba(182,154,104,0.15)]"
            />
            <button
              type="submit"
              disabled={checking}
              className="oj-wipe rounded-[2px] border border-oj-forest bg-oj-forest font-body text-[11px] font-600 uppercase tracking-[0.26em] text-oj-cream px-7 py-3.5"
            >
              {checking ? "Checking..." : "Check Balance"}
            </button>
          </form>

          {result ? (
            <div className={`p-4 border rounded-[2px] font-body text-sm ${result.valid ? "bg-emerald-50 border-emerald-200 text-emerald-900" : "bg-red-50 border-red-200 text-red-800"}`}>
              {result.valid ? (
                <div>
                  <p className="font-600 text-base">🎁 Gift Card Active</p>
                  <p className="mt-1 font-mono">Code: <strong>{result.code}</strong></p>
                  <p className="mt-1 font-display text-2xl font-600 text-emerald-800">
                    {formatPaise(result.remainingBalancePaise ?? 0)}
                  </p>
                  <p className="text-xs text-emerald-700 mt-1">Available balance ready for checkout.</p>
                </div>
              ) : (
                <p className="font-500">❌ {result.error}</p>
              )}
            </div>
          ) : null}
        </section>
      </div>
    </main>
  );
}
