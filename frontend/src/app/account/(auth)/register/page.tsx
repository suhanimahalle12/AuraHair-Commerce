"use client";

import { useState } from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { registerSchema } from "@/lib/validation/auth";
import { FormAlert, SubmitButton, TextField } from "@/components/auth/FormControls";
import type { ApiErrorBody } from "@/lib/api";

export default function RegisterPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const parsed = registerSchema.safeParse({ name, email, password, marketingOptIn });
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0]?.toString() ?? "_";
        if (!errors[key]) errors[key] = issue.message;
      }
      setFieldErrors(errors);
      return;
    }

    setPending(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      if (res.status === 201) {
        const result = await signIn("credentials", {
          email: parsed.data.email,
          password: parsed.data.password,
          redirect: false,
        });
        // Full-page navigation, not router.push + router.refresh: the refresh
        // races the push (last RSC response wins) and can strand the user on a
        // silent page. A hard navigation also guarantees every server
        // component renders with the fresh session cookie.
        window.location.assign(result?.ok ? "/" : "/account/login");
        return;
      }

      const body = (await res.json()) as ApiErrorBody;
      if (body.error.fields) setFieldErrors(body.error.fields);
      setFormError(body.error.fields ? null : body.error.message);
    } catch {
      setFormError("We couldn't create your account just now. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="font-display text-[36px] font-400 leading-none text-oj-forest">Begin your ritual</h1>
        <p className="mt-3 font-body text-sm font-300 leading-relaxed text-oj-muted">
          Create an account to earn rewards with every order.
        </p>
      </div>

      {formError ? <FormAlert tone="error">{formError}</FormAlert> : null}

      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
        <TextField
          label="Full name"
          name="name"
          value={name}
          onChange={setName}
          error={fieldErrors.name}
          autoComplete="name"
        />
        <TextField
          label="Email"
          name="email"
          type="email"
          value={email}
          onChange={setEmail}
          error={fieldErrors.email}
          autoComplete="email"
        />
        <TextField
          label="Password"
          name="password"
          type="password"
          value={password}
          onChange={setPassword}
          error={fieldErrors.password}
          autoComplete="new-password"
          placeholder="8+ characters, letters and numbers"
        />
        <label className="flex items-start gap-3 font-body text-xs font-300 leading-relaxed text-oj-muted">
          <input
            type="checkbox"
            checked={marketingOptIn}
            onChange={(e) => setMarketingOptIn(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-oj-forest"
          />
          Send me occasional notes on new rituals and ingredients. No noise, ever.
        </label>
        <SubmitButton pending={pending}>Create account</SubmitButton>
      </form>

      <p className="font-body text-xs text-oj-muted">
        Already with us?{" "}
        <Link href="/account/login" className="oj-link text-oj-forest transition-colors hover:text-oj-gold-text">
          Sign in
        </Link>
      </p>
    </div>
  );
}
