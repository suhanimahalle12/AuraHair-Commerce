"use client";

import { useState } from "react";
import { useToast } from "@/components/ui/ToastProvider";

export function AskQuestionForm({ slug }: { slug: string }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [question, setQuestion] = useState("");
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2 || question.trim().length < 10) {
      toast("Add your name and a little more detail to the question.", "error");
      return;
    }
    setPending(true);
    try {
      const res = await fetch(`/api/products/${slug}/questions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), question: question.trim() }),
      });
      if (res.status === 201) {
        setDone(true);
        toast("Your question is with the atelier.");
      } else {
        const body = (await res.json()) as { error?: { message?: string } };
        toast(body.error?.message ?? "We couldn't send that just now.", "error");
      }
    } catch {
      toast("We couldn't send that just now.", "error");
    } finally {
      setPending(false);
    }
  }

  if (done) {
    return (
      <p className="font-body text-sm text-oj-ink/70">
        Thank you — your question will appear here once the atelier answers it.
      </p>
    );
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-fit border border-oj-forest/30 px-6 py-3 font-body text-[11px] font-600 uppercase tracking-[0.22em] text-oj-forest transition-colors hover:border-oj-gold hover:text-oj-gold"
      >
        Ask a question
      </button>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex max-w-lg flex-col gap-4">
      <label className="flex flex-col gap-1.5">
        <span className="font-body text-[11px] font-600 uppercase tracking-[0.22em] text-oj-forest">
          Your name
        </span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="border border-oj-forest/25 bg-white/60 px-4 py-3 font-body text-sm text-oj-ink outline-none focus:border-oj-gold"
        />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="font-body text-[11px] font-600 uppercase tracking-[0.22em] text-oj-forest">
          Your question
        </span>
        <textarea
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          rows={3}
          className="border border-oj-forest/25 bg-white/60 px-4 py-3 font-body text-sm text-oj-ink outline-none focus:border-oj-gold"
        />
      </label>
      <button
        type="submit"
        disabled={pending}
        className="w-fit border border-oj-forest bg-oj-forest px-6 py-3 font-body text-[11px] font-600 uppercase tracking-[0.22em] text-oj-sand transition-colors duration-500 hover:bg-oj-forest-deep disabled:opacity-60"
      >
        {pending ? "Sending…" : "Send question"}
      </button>
    </form>
  );
}
