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
    `group flex flex-col items-start gap-1.5 rounded-[2px] border px-7 py-6 text-left transition-all duration-500 ease-[cubic-bezier(.16,.84,.44,1)] ${
      active ? "border-oj-forest bg-white shadow-[inset_0_0_0_1px_var(--oj-forest)]" : "border-oj-taupe/50 bg-white hover:-translate-y-0.5 hover:border-oj-gold hover:shadow-[0_18px_36px_-26px_rgba(48,40,32,0.35)]"
    }`;

  const stepLabel = "font-body text-[10.5px] font-600 uppercase tracking-[0.36em] text-oj-gold-text";

  if (step === 3 && regimen) {
    const totalPaise = regimen.reduce((sum, s) => sum + s.product.minPricePaise, 0);
    return (
      <div className="flex flex-col gap-14">
        <div className="text-center">
          <p className={stepLabel}>Your ritual</p>
          <h2 className="mt-4 font-display text-[clamp(32px,4.4vw,52px)] font-400 leading-tight text-oj-forest">
            {regimen.length} formulas, in order of use
          </h2>
        </div>
        <ol className="grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-4 lg:gap-x-8">
          {regimen.map((s, i) => (
            <li key={s.product.id} className="flex flex-col gap-4">
              <p className="border-b border-oj-taupe/40 pb-3 font-body text-[10.5px] font-600 uppercase tracking-[0.3em] text-oj-gold-text">
                {i + 1} · {s.role}
              </p>
              <p className="min-h-10 font-body text-[13px] font-300 leading-[1.75] text-oj-ink/75">
                {s.why}
              </p>
              <ProductCard product={s.product} />
            </li>
          ))}
        </ol>
        <div className="flex flex-col items-center gap-5 border-t border-oj-taupe/30 pt-12">
          <button
            type="button"
            disabled={adding || pending}
            onClick={addFullRitual}
            className="oj-wipe w-full rounded-[2px] border border-oj-forest bg-oj-forest px-10 py-[18px] font-body text-[11px] font-600 uppercase tracking-[0.28em] text-oj-cream disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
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
            className="oj-link font-body text-[10.5px] font-600 uppercase tracking-[0.24em] text-oj-muted transition-colors duration-300 hover:text-oj-forest"
          >
            Start over
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-10">
      <div className="flex justify-center gap-3" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <span key={i} className={`h-px w-14 transition-colors duration-700 ${i <= step ? "bg-oj-gold" : "bg-oj-taupe/40"}`} />
        ))}
      </div>

      {step === 0 ? (
        <fieldset className="flex flex-col gap-3.5">
          <legend className="mb-6 w-full text-center">
            <span className={stepLabel}>Question 1 of 3</span>
            <span className="mt-4 block font-display text-[clamp(28px,3.6vw,40px)] font-400 leading-tight text-oj-forest">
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
              <span className="font-display text-[21px] font-500 leading-snug text-oj-forest">{c.title}</span>
            </button>
          ))}
        </fieldset>
      ) : null}

      {step === 1 ? (
        <fieldset className="flex flex-col gap-3.5">
          <legend className="mb-6 w-full text-center">
            <span className={stepLabel}>Question 2 of 3</span>
            <span className="mt-4 block font-display text-[clamp(28px,3.6vw,40px)] font-400 leading-tight text-oj-forest">
              And its texture?
            </span>
          </legend>
          <div className="grid grid-cols-2 gap-3.5">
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
                <span className="font-display text-[21px] font-500 leading-snug text-oj-forest">{h.label}</span>
              </button>
            ))}
          </div>
          <button type="button" onClick={() => setStep(0)} className="mx-auto mt-2 font-body text-[10.5px] font-600 uppercase tracking-[0.24em] text-oj-muted transition-colors duration-300 hover:text-oj-forest">
            ← Back
          </button>
        </fieldset>
      ) : null}

      {step === 2 ? (
        <fieldset className="flex flex-col gap-3.5">
          <legend className="mb-6 w-full text-center">
            <span className={stepLabel}>Question 3 of 3</span>
            <span className="mt-4 block font-display text-[clamp(28px,3.6vw,40px)] font-400 leading-tight text-oj-forest">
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
              <span className="font-display text-[21px] font-500 leading-snug text-oj-forest">{s.label}</span>
              <span className="font-body text-[13px] font-300 leading-relaxed text-oj-muted">{s.hint}</span>
            </button>
          ))}
          {loading ? (
            <p aria-live="polite" className="text-center font-body text-[12px] tracking-[0.04em] text-oj-muted">
              Composing your ritual…
            </p>
          ) : null}
          <button type="button" onClick={() => setStep(1)} className="mx-auto mt-2 font-body text-[10.5px] font-600 uppercase tracking-[0.24em] text-oj-muted transition-colors duration-300 hover:text-oj-forest">
            ← Back
          </button>
        </fieldset>
      ) : null}
    </div>
  );
}
