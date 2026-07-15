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
      <p className="font-body text-sm text-oj-ink/70">
        Thank you — your comment will appear once it clears moderation.
      </p>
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
          Your comment
        </span>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={4}
          className="border border-oj-forest/25 bg-white/60 px-4 py-3 font-body text-sm text-oj-ink outline-none focus:border-oj-gold"
        />
      </label>
      <button
        type="submit"
        disabled={pending}
        className="w-fit border border-oj-forest bg-oj-forest px-6 py-3 font-body text-[11px] font-600 uppercase tracking-[0.22em] text-oj-sand transition-colors duration-500 hover:bg-oj-forest-deep disabled:opacity-60"
      >
        {pending ? "Sending…" : "Post comment"}
      </button>
    </form>
  );
}
