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
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={name}
        className="font-body text-[11px] font-600 uppercase tracking-[0.22em] text-oj-forest"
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
        className="w-full border border-oj-forest/25 bg-white/60 px-4 py-3 font-body text-sm text-oj-ink outline-none transition-colors duration-300 focus:border-oj-gold"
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
      className="group relative w-full overflow-hidden border border-oj-forest bg-oj-forest px-6 py-3.5 font-body text-[12px] font-600 uppercase tracking-[0.22em] text-oj-sand transition-colors duration-500 hover:bg-oj-forest-deep disabled:cursor-not-allowed disabled:opacity-60"
    >
      {props.pending ? "One moment…" : props.children}
    </button>
  );
}

export function FormAlert(props: { tone: "error" | "success"; children: React.ReactNode }) {
  const tone =
    props.tone === "error"
      ? "border-red-800/30 bg-red-50 text-red-900"
      : "border-oj-forest/20 bg-oj-sand/50 text-oj-forest";
  return (
    <p role={props.tone === "error" ? "alert" : "status"} className={`border px-4 py-3 font-body text-sm ${tone}`}>
      {props.children}
    </p>
  );
}
