"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { resetPasswordSchema } from "@/lib/validation/auth";
import { FormAlert, SubmitButton, TextField } from "@/components/auth/FormControls";
import type { ApiErrorBody } from "@/lib/api";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";

  const [password, setPassword] = useState("");
  const [fieldError, setFieldError] = useState<string | undefined>(undefined);
  const [formError, setFormError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setFieldError(undefined);

    const parsed = resetPasswordSchema.safeParse({ token, password });
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      if (issue?.path[0] === "token") setFormError("This reset link is invalid or incomplete.");
      else setFieldError(issue?.message);
      return;
    }

    setPending(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      if (res.ok) {
        setDone(true);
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
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-3xl font-500 text-oj-forest">Choose a new password</h1>
        <p className="mt-2 font-body text-sm font-300 text-oj-ink/70">
          Set a fresh password for your OJAS account.
        </p>
      </div>

      {done ? (
        <>
          <FormAlert tone="success">Your password has been updated.</FormAlert>
          <Link
            href="/account/login"
            className="border border-oj-forest bg-oj-forest px-6 py-3.5 text-center font-body text-[12px] font-600 uppercase tracking-[0.22em] text-oj-sand transition-colors duration-500 hover:bg-oj-forest-deep"
          >
            Sign in
          </Link>
        </>
      ) : (
        <>
          {formError ? <FormAlert tone="error">{formError}</FormAlert> : null}
          <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
            <TextField
              label="New password"
              name="password"
              type="password"
              value={password}
              onChange={setPassword}
              error={fieldError}
              autoComplete="new-password"
              placeholder="8+ characters, letters and numbers"
            />
            <SubmitButton pending={pending}>Update password</SubmitButton>
          </form>
        </>
      )}
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetPasswordForm />
    </Suspense>
  );
}
