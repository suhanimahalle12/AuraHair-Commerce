"use client";

import { useState } from "react";
import { useToast } from "@/components/ui/ToastProvider";
import { formatPaise } from "@/lib/money";

const PRESETS = [100, 250, 500];

export function RedeemPanel({
  balance,
  paisePerPoint,
}: {
  balance: number;
  paisePerPoint: number;
}) {
  const { toast } = useToast();
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<{ code: string; amountPaise: number } | null>(null);
  const [remaining, setRemaining] = useState(balance);

  async function redeem(points: number) {
    setPending(true);
    try {
      const res = await fetch("/api/rewards/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ points }),
      });
      const body = (await res.json()) as {
        code?: string;
        amountPaise?: number;
        remainingPoints?: number;
        error?: { message: string };
      };
      if (res.ok && body.code) {
        setResult({ code: body.code, amountPaise: body.amountPaise ?? 0 });
        setRemaining(body.remainingPoints ?? remaining - points);
        toast("Points redeemed — your code is ready.");
      } else {
        toast(body.error?.message ?? "We couldn't redeem just now.", "error");
      }
    } catch {
      toast("We couldn't redeem just now.", "error");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {result ? (
        <div className="border border-oj-gold/50 bg-oj-gold/10 p-6 text-center">
          <p className="font-body text-[11px] font-600 uppercase tracking-[0.28em] text-oj-gold">
            Your code · worth {formatPaise(result.amountPaise)}
          </p>
          <p className="mt-2 select-all font-display text-3xl tracking-[0.14em] text-oj-forest">
            {result.code}
          </p>
          <p className="mt-2 font-body text-xs text-oj-ink/75">
            Apply it in the promo field at checkout. Single use, yours alone.
          </p>
        </div>
      ) : null}
      <div className="flex flex-wrap gap-3">
        {PRESETS.map((points) => (
          <button
            key={points}
            type="button"
            disabled={pending || remaining < points}
            onClick={() => redeem(points)}
            className="border border-oj-forest/30 px-6 py-3.5 font-body text-[11px] font-600 uppercase tracking-[0.18em] text-oj-forest transition-colors hover:border-oj-gold hover:text-oj-gold disabled:cursor-not-allowed disabled:opacity-40"
          >
            {points} pts → {formatPaise(points * paisePerPoint)}
          </button>
        ))}
      </div>
      <p className="font-body text-xs text-oj-ink/75">
        Balance after redemptions: {remaining} points.
      </p>
    </div>
  );
}
