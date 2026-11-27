"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { loginSchema } from "@/lib/validation/auth";
import { FormAlert, SubmitButton, TextField } from "@/components/auth/FormControls";

function LoginForm() {
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const parsed = loginSchema.safeParse({ email, password });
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
      const result = await signIn("credentials", {
        email: parsed.data.email,
        password: parsed.data.password,
        redirect: false,
      });
      if (result?.ok) {
        // Full-page navigation, not router.push + router.refresh: the refresh
        // races the push (last RSC response wins) and can strand the user on a
        // silent login page. A hard navigation also guarantees every server
        // component renders with the fresh session cookie.
        let destination = callbackUrl ?? "/";
        if (!callbackUrl) {
          // No explicit destination: admins land in the panel, customers on home.
          const sessionRes = await fetch("/api/auth/session");
          const session = (await sessionRes.json()) as { user?: { role?: string } };
          if (session?.user?.role === "admin") destination = "/admin";
        }
        window.location.assign(destination);
        return;
      } else {
        setFormError("That email and password don't match our records.");
      }
    } catch {
      setFormError("We couldn't sign you in just now. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="font-display text-[36px] font-400 leading-none text-oj-forest">Welcome back</h1>
        <p className="mt-3 font-body text-sm font-300 leading-relaxed text-oj-muted">
          Sign in to your rituals, orders and rewards.
        </p>
      </div>

      {formError ? <FormAlert tone="error">{formError}</FormAlert> : null}

      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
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
          autoComplete="current-password"
        />
        <SubmitButton pending={pending}>Sign in</SubmitButton>
      </form>

      <div className="relative flex items-center justify-center my-1">
        <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-oj-taupe/40" /></div>
        <span className="relative bg-white px-4 font-body text-[10.5px] font-500 uppercase tracking-[0.3em] text-oj-muted">or</span>
      </div>

      <button
        type="button"
        onClick={() => signIn("google", { callbackUrl: callbackUrl ?? "/" })}
        className="flex w-full items-center justify-center gap-3 rounded-[2px] border border-oj-taupe/60 bg-white py-4 font-body text-[13px] font-500 tracking-[0.02em] text-oj-forest transition-colors duration-300 hover:border-oj-forest/50 hover:bg-oj-pearl"
      >
        <svg width="18" height="18" viewBox="0 0 24 24">
          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
          <path fill="#FBBC05" d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.62z"/>
          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
        </svg>
        Continue with Google
      </button>

      <div className="flex items-center justify-between font-body text-xs text-oj-muted">
        <Link href="/account/forgot-password" className="oj-link text-oj-forest transition-colors hover:text-oj-gold-text">
          Forgot password?
        </Link>
        <Link href="/account/register" className="oj-link text-oj-forest transition-colors hover:text-oj-gold-text">
          Create an account
        </Link>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
