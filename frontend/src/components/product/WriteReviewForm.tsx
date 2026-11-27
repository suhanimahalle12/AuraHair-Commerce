"use client";

import { useState } from "react";
import { useToast } from "@/components/ui/ToastProvider";

/**
 * Customer review submission for the PDP (Bug sheet #5 / CLAUDE.md §3.3).
 * Mirrors AskQuestionForm's collapsed-button → inline-form pattern; reviews
 * enter moderation as `pending` and appear once approved in the admin panel.
 */
export function WriteReviewForm({ slug }: { slug: string }) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [hovered, setHovered] = useState(0);
  const [name, setName] = useState("");
  const [title, setTitle] = useState("");
  const [review, setReview] = useState("");
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (rating < 1) {
      toast("Pick a star rating first.", "error");
      return;
    }
    if (name.trim().length < 2 || review.trim().length < 10) {
      toast("Add your name and a little more detail to the review.", "error");
      return;
    }
    setPending(true);
    try {
      const res = await fetch(`/api/products/${slug}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          rating,
          title: title.trim(),
          review: review.trim(),
        }),
      });
      if (res.status === 201) {
        setDone(true);
        toast("Your review is with the atelier.");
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
        Thank you — your review will appear here once the atelier approves it.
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
        Write a review
      </button>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex w-full max-w-lg flex-col gap-5">
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 font-body text-[10.5px] font-600 uppercase tracking-[0.24em] text-oj-muted">
          Your rating
        </legend>
        <div className="flex gap-1" role="radiogroup" aria-label="Star rating">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              role="radio"
              aria-checked={rating === star}
              aria-label={`${star} star${star > 1 ? "s" : ""}`}
              onClick={() => setRating(star)}
              onMouseEnter={() => setHovered(star)}
              onMouseLeave={() => setHovered(0)}
              className={`text-[26px] leading-none transition-colors ${
                star <= (hovered || rating) ? "text-oj-gold" : "text-oj-taupe/50"
              }`}
            >
              ★
            </button>
          ))}
        </div>
      </fieldset>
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
          Title <span className="normal-case tracking-normal text-oj-muted/80">(optional)</span>
        </span>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="rounded-[2px] border border-oj-taupe/60 bg-white px-4 py-3.5 font-body text-sm text-oj-ink outline-none transition-[border-color,box-shadow] duration-300 hover:border-oj-taupe focus:border-oj-gold focus:shadow-[0_0_0_3px_rgba(182,154,104,0.15)]"
        />
      </label>
      <label className="flex flex-col gap-2">
        <span className="font-body text-[10.5px] font-600 uppercase tracking-[0.24em] text-oj-muted">
          Your review
        </span>
        <textarea
          value={review}
          onChange={(e) => setReview(e.target.value)}
          rows={4}
          className="rounded-[2px] border border-oj-taupe/60 bg-white px-4 py-3.5 font-body text-sm text-oj-ink outline-none transition-[border-color,box-shadow] duration-300 hover:border-oj-taupe focus:border-oj-gold focus:shadow-[0_0_0_3px_rgba(182,154,104,0.15)]"
        />
      </label>
      <button
        type="submit"
        disabled={pending}
        className="oj-wipe w-fit rounded-[2px] border border-oj-forest bg-oj-forest px-8 py-4 font-body text-[11px] font-600 uppercase tracking-[0.28em] text-oj-cream disabled:opacity-60"
      >
        {pending ? "Sending…" : "Send review"}
      </button>
    </form>
  );
}
