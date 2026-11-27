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
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      {error ? <FormAlert tone="error">{error}</FormAlert> : null}
      <div className="grid gap-6 sm:grid-cols-2">
        <TextField label="Your name" name="name" value={name} onChange={setName} autoComplete="name" />
        <TextField label="Email" name="email" type="email" value={email} onChange={setEmail} autoComplete="email" />
      </div>
      <div className="grid gap-6 sm:grid-cols-2">
        <TextField label="Phone (optional)" name="phone" value={phone} onChange={setPhone} autoComplete="tel" />
        <TextField label="Subject (optional)" name="subject" value={subject} onChange={setSubject} />
      </div>
      <label className="flex flex-col gap-2">
        <span className="font-body text-[10.5px] font-600 uppercase tracking-[0.24em] text-oj-muted">
          Your message
        </span>
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={6}
          className="rounded-[2px] border border-oj-taupe/60 bg-white px-4 py-3.5 font-body text-sm leading-relaxed text-oj-ink outline-none transition-[border-color,box-shadow] duration-300 hover:border-oj-taupe focus:border-oj-gold focus:shadow-[0_0_0_3px_rgba(182,154,104,0.15)]"
        />
      </label>
      <SubmitButton pending={pending}>Send message</SubmitButton>
    </form>
  );
}
