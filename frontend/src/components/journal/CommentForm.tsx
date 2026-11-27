"use client";

import { useState } from "react";
import { useToast } from "@/components/ui/ToastProvider";

export function CommentForm({ slug }: { slug: string }) {
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [body, setBody] = useState("");
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2 || body.trim().length < 5) {
      toast("Add your name and a little more to the comment.", "error");
      return;
    }
    setPending(true);
    try {
      const res = await fetch(`/api/journal/${slug}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), body: body.trim() }),
      });
      if (res.status === 201) {
        setDone(true);
        toast("Comment received — it appears after moderation.");
      } else {
        const parsed = (await res.json()) as { error?: { message?: string } };
        toast(parsed.error?.message ?? "We couldn't post that just now.", "error");
      }
    } catch {
      toast("We couldn't post that just now.", "error");
    } finally {
      setPending(false);
    }
  }

  if (done) {
    return (
      <p className="rounded-[2px] border border-oj-gold/30 bg-oj-sand/40 px-5 py-4 font-body text-[13.5px] leading-relaxed text-oj-forest">
        Thank you — your comment will appear once it clears moderation.
      </p>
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
          Your comment
        </span>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={4}
          className="rounded-[2px] border border-oj-taupe/60 bg-white px-4 py-3.5 font-body text-sm text-oj-ink outline-none transition-[border-color,box-shadow] duration-300 hover:border-oj-taupe focus:border-oj-gold focus:shadow-[0_0_0_3px_rgba(182,154,104,0.15)]"
        />
      </label>
      <button
        type="submit"
        disabled={pending}
        className="oj-wipe w-fit rounded-[2px] border border-oj-forest bg-oj-forest px-8 py-4 font-body text-[11px] font-600 uppercase tracking-[0.28em] text-oj-cream disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "Sending…" : "Post comment"}
      </button>
    </form>
  );
}
