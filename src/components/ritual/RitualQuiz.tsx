"use client";

import { useState } from "react";
import { useCart } from "@/components/cart/CartProvider";
import { useToast } from "@/components/ui/ToastProvider";
import { ProductCard } from "@/components/product/ProductCard";
import { formatPaise } from "@/lib/money";
import type { RitualStep } from "@/lib/ritual";

interface QuizProps {
  concerns: { title: string; slug: string }[];
}

const HAIR_TYPES = [
  { value: "straight", label: "Straight" },
  { value: "wavy", label: "Wavy" },
  { value: "curly", label: "Curly" },
  { value: "coily", label: "Coily" },
] as const;

const SCALP_STATES = [
  { value: "oily", label: "Oily by evening", hint: "Wash days come fast" },
  { value: "balanced", label: "Balanced", hint: "Rarely think about it" },
  { value: "dry", label: "Dry or tight", hint: "Occasional itch, no flakes" },
  { value: "flaky", label: "Flake-prone", hint: "Visible flakes some weeks" },
] as const;

export function RitualQuiz({ concerns }: QuizProps) {
  const { addItem, pending } = useCart();
  const { toast } = useToast();

  const [step, setStep] = useState(0);
  const [concernSlug, setConcernSlug] = useState("");
  const [hairType, setHairType] = useState("");
  const [scalpState, setScalpState] = useState("");
  const [regimen, setRegimen] = useState<RitualStep[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [adding, setAdding] = useState(false);

  async function fetchRegimen(finalScalpState: string) {
    setLoading(true);
    try {
      const res = await fetch("/api/ritual/recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ concernSlug, hairType, scalpState: finalScalpState }),
      });
      if (res.ok) {
        const body = (await res.json()) as { steps: RitualStep[] };
        setRegimen(body.steps);
        setStep(3);
      } else {
        toast("We couldn't compose your ritual just now. Please try again.", "error");
      }
    } catch {
      toast("We couldn't compose your ritual just now. Please try again.", "error");
    } finally {
      setLoading(false);
    }
  }

  async function addFullRitual() {
    if (!regimen) return;
    setAdding(true);
    let added = 0;
    for (const s of regimen) {
      if (s.product.defaultSku && s.product.defaultVariantAvailable) {
        const ok = await addItem(s.product.slug, s.product.defaultSku, 1);
        if (ok) added += 1;
      }
    }
    setAdding(false);
    if (added > 0) toast(`Your ritual of ${added} is in the cart.`);
  }

  const optionClass = (active: boolean) =>
    `flex flex-col items-start gap-1 border px-6 py-5 text-left transition-colors duration-300 ${
      active ? "border-oj-gold bg-oj-gold/10" : "border-oj-forest/20 bg-white/40 hover:border-oj-gold/60"
    }`;

  const stepLabel = "font-body text-[11px] font-600 uppercase tracking-[0.42em] text-oj-gold";

  if (step === 3 && regimen) {
    const totalPaise = regimen.reduce((sum, s) => sum + s.product.minPricePaise, 0);
    return (
      <div className="flex flex-col gap-10">
        <div className="text-center">
          <p className={stepLabel}>Your ritual</p>
          <h2 className="mt-3 font-display text-3xl font-500 text-oj-forest">
            {regimen.length} formulas, in order of use
          </h2>
        </div>
        <ol className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {regimen.map((s, i) => (
            <li key={s.product.id} className="flex flex-col gap-3">
              <p className="font-body text-[11px] font-700 uppercase tracking-[0.22em] text-oj-forest">
                {i + 1} · {s.role}
              </p>
              <p className="min-h-10 font-body text-xs font-300 leading-relaxed text-oj-ink/60">
                {s.why}
              </p>
              <ProductCard product={s.product} />
            </li>
          ))}
        </ol>
        <div className="flex flex-col items-center gap-4">
          <button
            type="button"
            disabled={adding || pending}
            onClick={addFullRitual}
            className="border border-oj-forest bg-oj-forest px-10 py-4 font-body text-[12px] font-600 uppercase tracking-[0.28em] text-oj-sand transition-colors duration-500 hover:bg-oj-forest-deep disabled:opacity-60"
          >
            {adding ? "Adding…" : `Add the full ritual · ${formatPaise(totalPaise)}`}
          </button>
          <button
            type="button"
            onClick={() => {
              setStep(0);
              setRegimen(null);
              setConcernSlug("");
              setHairType("");
              setScalpState("");
            }}
            className="font-body text-[11px] font-600 uppercase tracking-[0.18em] text-oj-ink/50 underline-offset-4 hover:text-oj-gold hover:underline"
          >
            Start over
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-8">
      <div className="flex justify-center gap-2" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <span key={i} className={`h-1 w-10 ${i <= step ? "bg-oj-gold" : "bg-oj-forest/15"}`} />
        ))}
      </div>

      {step === 0 ? (
        <fieldset className="flex flex-col gap-4">
          <legend className="mb-2 text-center">
            <span className={stepLabel}>Question 1 of 3</span>
            <span className="mt-2 block font-display text-2xl font-500 text-oj-forest">
              What is your hair asking for?
            </span>
          </legend>
          {concerns.map((c) => (
            <button
              key={c.slug}
              type="button"
              className={optionClass(concernSlug === c.slug)}
              onClick={() => {
                setConcernSlug(c.slug);
                setStep(1);
              }}
            >
              <span className="font-body text-sm font-600 text-oj-forest">{c.title}</span>
            </button>
          ))}
        </fieldset>
      ) : null}

      {step === 1 ? (
        <fieldset className="flex flex-col gap-4">
          <legend className="mb-2 text-center">
            <span className={stepLabel}>Question 2 of 3</span>
            <span className="mt-2 block font-display text-2xl font-500 text-oj-forest">
              And its texture?
            </span>
          </legend>
          <div className="grid grid-cols-2 gap-4">
            {HAIR_TYPES.map((h) => (
              <button
                key={h.value}
                type="button"
                className={optionClass(hairType === h.value)}
                onClick={() => {
                  setHairType(h.value);
                  setStep(2);
                }}
              >
                <span className="font-body text-sm font-600 text-oj-forest">{h.label}</span>
              </button>
            ))}
          </div>
          <button type="button" onClick={() => setStep(0)} className="mx-auto font-body text-[11px] uppercase tracking-[0.18em] text-oj-ink/50 hover:text-oj-gold">
            ← Back
          </button>
        </fieldset>
      ) : null}

      {step === 2 ? (
        <fieldset className="flex flex-col gap-4">
          <legend className="mb-2 text-center">
            <span className={stepLabel}>Question 3 of 3</span>
            <span className="mt-2 block font-display text-2xl font-500 text-oj-forest">
              How does your scalp behave?
            </span>
          </legend>
          {SCALP_STATES.map((s) => (
            <button
              key={s.value}
              type="button"
              disabled={loading}
              className={optionClass(scalpState === s.value)}
              onClick={() => {
                setScalpState(s.value);
                void fetchRegimen(s.value);
              }}
            >
              <span className="font-body text-sm font-600 text-oj-forest">{s.label}</span>
              <span className="font-body text-xs font-300 text-oj-ink/60">{s.hint}</span>
            </button>
          ))}
          {loading ? (
            <p aria-live="polite" className="text-center font-body text-xs text-oj-ink/60">
              Composing your ritual…
            </p>
          ) : null}
          <button type="button" onClick={() => setStep(1)} className="mx-auto font-body text-[11px] uppercase tracking-[0.18em] text-oj-ink/50 hover:text-oj-gold">
            ← Back
          </button>
        </fieldset>
      ) : null}
    </div>
  );
}
