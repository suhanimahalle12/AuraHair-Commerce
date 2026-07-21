"use client";

import { useState } from "react";
import { useToast } from "@/components/ui/ToastProvider";
import { emailSchema } from "@/lib/validation/auth";

export function NewsletterForm({ source, dark = false }: { source: string; dark?: boolean }) {
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = emailSchema.safeParse(email);
    if (!parsed.success) {
      toast("Please enter a valid email address.", "error");
      return;
    }
    setPending(true);
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: parsed.data, source }),
      });
      if (res.ok) {
        setDone(true);
        toast("Welcome to the letters.");
      } else {
        toast("We couldn't subscribe you just now. Please try again.", "error");
      }
    } catch {
      toast("We couldn't subscribe you just now. Please try again.", "error");
    } finally {
      setPending(false);
    }
  }

  if (done) {
    return (
      <p className={`font-body text-sm ${dark ? "text-oj-sand/80" : "text-oj-ink/70"}`}>
        You&apos;re in. One considered letter a month.
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex w-full max-w-md">
      <label htmlFor={`newsletter-${source}`} className="sr-only">
        Email address
      </label>
      <input
        id={`newsletter-${source}`}
        suppressHydrationWarning
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Your email"
        autoComplete="email"
        className={`min-w-0 flex-1 border px-4 py-3 font-body text-sm outline-none transition-colors ${
          dark
            ? "border-oj-sand/25 bg-transparent text-oj-sand placeholder:text-oj-sand/40 focus:border-oj-gold-light"
            : "border-oj-forest/25 bg-white/60 text-oj-ink placeholder:text-oj-ink/40 focus:border-oj-gold"
        }`}
      />
      <button
        type="submit"
        suppressHydrationWarning
        disabled={pending}
        className={`shrink-0 border px-5 py-3 font-body text-[11px] font-600 uppercase tracking-[0.22em] transition-colors duration-500 disabled:opacity-60 ${
          dark
            ? "border-oj-sand/25 bg-oj-sand text-oj-forest-deep hover:bg-oj-gold-light"
            : "border-oj-forest bg-oj-forest text-oj-sand hover:bg-oj-forest-deep"
        }`}
      >
        {pending ? "…" : "Subscribe"}
      </button>
    </form>
  );
}
