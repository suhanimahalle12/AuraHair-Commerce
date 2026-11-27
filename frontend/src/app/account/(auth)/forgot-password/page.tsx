"use client";

import { useState } from "react";
import Link from "next/link";
import { forgotPasswordSchema } from "@/lib/validation/auth";
import { FormAlert, SubmitButton, TextField } from "@/components/auth/FormControls";
import type { ApiErrorBody } from "@/lib/api";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [fieldError, setFieldError] = useState<string | undefined>(undefined);
  const [formError, setFormError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setFieldError(undefined);

    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) {
      setFieldError(parsed.error.issues[0]?.message);
      return;
    }

    setPending(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      if (res.ok) {
        setSent(true);
      } else {
        const body = (await res.json()) as ApiErrorBody;
        setFormError(body.error.message);
      }
    } catch {
      setFormError("We couldn't process that just now. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="font-display text-[36px] font-400 leading-none text-oj-forest">Reset your password</h1>
        <p className="mt-3 font-body text-sm font-300 leading-relaxed text-oj-muted">
          Enter your email and we&apos;ll send a reset link, valid for one hour.
        </p>
      </div>

      {sent ? (
        <FormAlert tone="success">
          If an account exists for that email, a reset link is on its way.
        </FormAlert>
      ) : (
        <>
          {formError ? <FormAlert tone="error">{formError}</FormAlert> : null}
          <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
            <TextField
              label="Email"
              name="email"
              type="email"
              value={email}
              onChange={setEmail}
              error={fieldError}
              autoComplete="email"
            />
            <SubmitButton pending={pending}>Send reset link</SubmitButton>
          </form>
        </>
      )}

      <p className="font-body text-xs text-oj-muted">
        Remembered it?{" "}
        <Link href="/account/login" className="oj-link text-oj-forest transition-colors hover:text-oj-gold-text">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}
