"use client";

import { useCallback } from "react";
import { useToast } from "@/components/ui/ToastProvider";
import { formatPaise } from "@/lib/money";

/** Shared admin UI primitives — one visual language across every module. */

export const inputClass =
  "w-full border border-oj-forest/25 bg-white/70 px-3 py-2.5 font-body text-sm text-oj-ink outline-none transition-colors focus:border-oj-gold disabled:opacity-50";

export function AField({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex min-w-0 flex-1 flex-col gap-1.5">
      <span className="font-body text-[10px] font-700 uppercase tracking-[0.18em] text-oj-forest">
        {label}
      </span>
      {children}
      {hint && !error ? <span className="font-body text-[11px] text-oj-ink/75">{hint}</span> : null}
      {error ? <span role="alert" className="font-body text-[11px] text-red-800">{error}</span> : null}
    </label>
  );
}

export function AInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={inputClass} />;
}

export function ATextArea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={inputClass} />;
}

export function ASelect(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={inputClass} />;
}

export function AToggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 font-body text-sm text-oj-ink">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 accent-oj-forest"
      />
      {label}
    </label>
  );
}

/** Rupee input that stores integer paise. */
export function RupeeInput({
  valuePaise,
  onChange,
  placeholder,
}: {
  valuePaise: number | null | undefined;
  onChange: (paise: number | null) => void;
  placeholder?: string;
}) {
  return (
    <input
      type="number"
      min={0}
      step="1"
      inputMode="numeric"
      placeholder={placeholder}
      value={valuePaise === null || valuePaise === undefined ? "" : String(valuePaise / 100)}
      onChange={(e) => {
        const v = e.target.value;
        onChange(v === "" ? null : Math.round(Number(v) * 100));
      }}
      className={inputClass}
    />
  );
}

export function TagInput({
  values,
  onChange,
  placeholder,
}: {
  values: string[];
  onChange: (v: string[]) => void;
  placeholder?: string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 border border-oj-forest/25 bg-white/70 px-2.5 py-2">
      {values.map((tag) => (
        <span key={tag} className="flex items-center gap-1.5 border border-oj-gold/40 bg-oj-gold/10 px-2 py-1 font-body text-xs text-oj-forest">
          {tag}
          <button type="button" aria-label={`Remove ${tag}`} onClick={() => onChange(values.filter((t) => t !== tag))} className="text-oj-ink/75 hover:text-red-800">
            ×
          </button>
        </span>
      ))}
      <input
        placeholder={placeholder ?? "Add + Enter"}
        className="min-w-28 flex-1 bg-transparent font-body text-sm text-oj-ink outline-none placeholder:text-oj-ink/35"
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            const v = e.currentTarget.value.trim();
            if (v && !values.includes(v)) onChange([...values, v]);
            e.currentTarget.value = "";
          }
        }}
      />
    </div>
  );
}

export function AButton({
  children,
  onClick,
  tone = "primary",
  disabled,
  type = "button",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  tone?: "primary" | "ghost" | "danger";
  disabled?: boolean;
  type?: "button" | "submit";
}) {
  const styles = {
    primary:
      "border-oj-forest bg-oj-forest text-oj-sand hover:bg-oj-forest-deep disabled:opacity-50",
    ghost:
      "border-oj-forest/30 text-oj-forest hover:border-oj-gold hover:text-oj-gold disabled:opacity-40",
    danger: "border-red-900/40 text-red-900 hover:bg-red-50 disabled:opacity-40",
  } as const;
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`border px-4 py-2.5 font-body text-[11px] font-600 uppercase tracking-[0.16em] transition-colors duration-300 ${styles[tone]}`}
    >
      {children}
    </button>
  );
}

export function Money({ paise }: { paise: number }) {
  return <span>{formatPaise(paise)}</span>;
}

export function StatusChip({ value, status, label }: { value?: string; status?: string; label?: string }) {
  const val = value || status || label || "";
  const tone =
    ["active", "published", "approved", "featured", "delivered", "paid", "processing", "shipped", "captured"].includes(val)
      ? "border-oj-forest/40 text-oj-forest"
      : ["pending", "draft", "new"].includes(val)
        ? "border-oj-gold/50 text-oj-gold"
        : "border-oj-ink/25 text-oj-ink/75";
  return (
    <span className={`inline-block border px-2 py-0.5 font-body text-[10px] font-600 uppercase tracking-[0.12em] ${tone}`}>
      {(label || val).replace(/_/g, " ")}
    </span>
  );
}

/** Fetch wrapper with the house error convention + toasts. */
export function useAdminApi() {
  const { toast } = useToast();
  return useCallback(
    async function call<T>(url: string, init?: RequestInit): Promise<T | null> {
      try {
        const res = await fetch(url, {
          ...init,
          headers: init?.body ? { "Content-Type": "application/json", ...init?.headers } : init?.headers,
        });
        if (!res.ok) {
          const body = (await res.json().catch(() => null)) as { error?: { message?: string; fields?: Record<string, string> } } | null;
          const fieldMsg = body?.error?.fields ? Object.values(body.error.fields)[0] : undefined;
          toast(fieldMsg ?? body?.error?.message ?? `Request failed (${res.status})`, "error");
          return null;
        }
        return (await res.json()) as T;
      } catch {
        toast("Network hiccup — please retry.", "error");
        return null;
      }
    },
    [toast],
  );
}
