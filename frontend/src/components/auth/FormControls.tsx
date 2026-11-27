"use client";

/** Shared form primitives for auth pages — one look, defined once. */

export function TextField(props: {
  label: string;
  name: string;
  type?: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  autoComplete?: string;
  placeholder?: string;
}) {
  const { label, name, type = "text", value, onChange, error, autoComplete, placeholder } = props;
  return (
    <div className="flex flex-col gap-2">
      <label
        htmlFor={name}
        className="font-body text-[10.5px] font-600 uppercase tracking-[0.24em] text-oj-muted"
      >
        {label}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        placeholder={placeholder}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${name}-error` : undefined}
        className="w-full rounded-[2px] border border-oj-taupe/60 bg-white px-4 py-3.5 font-body text-sm text-oj-ink outline-none transition-[border-color,box-shadow] duration-300 hover:border-oj-taupe focus:border-oj-gold focus:shadow-[0_0_0_3px_rgba(182,154,104,0.15)] aria-[invalid=true]:border-red-800/50"
      />
      {error ? (
        <p id={`${name}-error`} role="alert" className="font-body text-xs text-red-800">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function SubmitButton(props: { children: React.ReactNode; pending: boolean }) {
  return (
    <button
      type="submit"
      disabled={props.pending}
      className="oj-wipe group relative w-full overflow-hidden rounded-[2px] border border-oj-forest bg-oj-forest px-6 py-4 font-body text-[11px] font-600 uppercase tracking-[0.28em] text-oj-cream disabled:cursor-not-allowed disabled:opacity-60"
    >
      {props.pending ? "One moment…" : props.children}
    </button>
  );
}

export function FormAlert(props: { tone: "error" | "success"; children: React.ReactNode }) {
  const tone =
    props.tone === "error"
      ? "border-red-800/30 bg-red-50 text-red-900"
      : "border-oj-gold/30 bg-oj-sand/40 text-oj-forest";
  return (
    <p role={props.tone === "error" ? "alert" : "status"} className={`rounded-[2px] border px-4 py-3.5 font-body text-[13px] leading-relaxed ${tone}`}>
      {props.children}
    </p>
  );
}
