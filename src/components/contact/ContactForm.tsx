"use client";

import { useState } from "react";
import { FormAlert, SubmitButton, TextField } from "@/components/auth/FormControls";

export function ContactForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setPending(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, subject, message }),
      });
      if (res.status === 201) {
        setDone(true);
      } else {
        const body = (await res.json()) as { error?: { message?: string; fields?: Record<string, string> } };
        setError(
          body.error?.fields
            ? Object.values(body.error.fields)[0] ?? body.error.message ?? "Please check the form."
            : body.error?.message ?? "We couldn't send that just now.",
        );
      }
    } catch {
      setError("We couldn't send that just now. Please try again.");
    } finally {
      setPending(false);
    }
  }

  if (done) {
    return (
      <FormAlert tone="success">
        Thank you — your message is with the atelier. A human replies within one business day.
      </FormAlert>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      {error ? <FormAlert tone="error">{error}</FormAlert> : null}
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField label="Your name" name="name" value={name} onChange={setName} autoComplete="name" />
        <TextField label="Email" name="email" type="email" value={email} onChange={setEmail} autoComplete="email" />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField label="Phone (optional)" name="phone" value={phone} onChange={setPhone} autoComplete="tel" />
        <TextField label="Subject (optional)" name="subject" value={subject} onChange={setSubject} />
      </div>
      <label className="flex flex-col gap-1.5">
        <span className="font-body text-[11px] font-600 uppercase tracking-[0.22em] text-oj-forest">
          Your message
        </span>
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={6}
          className="border border-oj-forest/25 bg-white/60 px-4 py-3 font-body text-sm text-oj-ink outline-none focus:border-oj-gold"
        />
      </label>
      <SubmitButton pending={pending}>Send message</SubmitButton>
    </form>
  );
}
