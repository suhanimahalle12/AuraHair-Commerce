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
      <p className="font-body text-sm font-300 leading-relaxed text-oj-muted">
        Thank you — your question will appear here once the atelier answers it.
      </p>
    );
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-fit rounded-[2px] border border-oj-forest/25 px-8 py-3.5 font-body text-[10.5px] font-600 uppercase tracking-[0.28em] text-oj-forest transition-colors duration-500 hover:border-oj-forest hover:bg-oj-forest hover:text-oj-cream"
      >
        Ask a question
      </button>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex max-w-lg flex-col gap-5">
      <label className="flex flex-col gap-2">
        <span className="font-body text-[10.5px] font-600 uppercase tracking-[0.24em] text-oj-muted">
          Your name
        </span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="rounded-[2px] border border-oj-taupe/60 bg-white px-4 py-3.5 font-body text-sm text-oj-ink outline-none transition-[border-color,box-shadow] duration-300 hover:border-oj-taupe focus:border-oj-gold focus:shadow-[0_0_0_3px_rgba(182,154,104,0.15)]"
        />
      </label>
      <label className="flex flex-col gap-2">
        <span className="font-body text-[10.5px] font-600 uppercase tracking-[0.24em] text-oj-muted">
          Your question
        </span>
        <textarea
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          rows={3}
          className="rounded-[2px] border border-oj-taupe/60 bg-white px-4 py-3.5 font-body text-sm text-oj-ink outline-none transition-[border-color,box-shadow] duration-300 hover:border-oj-taupe focus:border-oj-gold focus:shadow-[0_0_0_3px_rgba(182,154,104,0.15)]"
        />
      </label>
      <button
        type="submit"
        disabled={pending}
        className="oj-wipe w-fit rounded-[2px] border border-oj-forest bg-oj-forest px-8 py-4 font-body text-[11px] font-600 uppercase tracking-[0.28em] text-oj-cream disabled:opacity-60"
      >
        {pending ? "Sending…" : "Send question"}
      </button>
    </form>
  );
}
