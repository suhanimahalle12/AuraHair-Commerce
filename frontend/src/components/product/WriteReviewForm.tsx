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
      <p className="font-body text-sm text-oj-ink/70">
        Thank you — your review will appear here once the atelier approves it.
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
        Write a review
      </button>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex w-full max-w-lg flex-col gap-4">
      <fieldset className="flex flex-col gap-1.5">
        <legend className="font-body text-[11px] font-600 uppercase tracking-[0.22em] text-oj-forest">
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
                star <= (hovered || rating) ? "text-oj-gold-light" : "text-oj-forest/20"
              }`}
            >
              ★
            </button>
          ))}
        </div>
      </fieldset>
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
          Title <span className="normal-case tracking-normal text-oj-ink/50">(optional)</span>
        </span>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="border border-oj-forest/25 bg-white/60 px-4 py-3 font-body text-sm text-oj-ink outline-none focus:border-oj-gold"
        />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="font-body text-[11px] font-600 uppercase tracking-[0.22em] text-oj-forest">
          Your review
        </span>
        <textarea
          value={review}
          onChange={(e) => setReview(e.target.value)}
          rows={4}
          className="border border-oj-forest/25 bg-white/60 px-4 py-3 font-body text-sm text-oj-ink outline-none focus:border-oj-gold"
        />
      </label>
      <button
        type="submit"
        disabled={pending}
        className="w-fit border border-oj-forest bg-oj-forest px-6 py-3 font-body text-[11px] font-600 uppercase tracking-[0.22em] text-oj-sand transition-colors duration-500 hover:bg-oj-forest-deep disabled:opacity-60"
      >
        {pending ? "Sending…" : "Send review"}
      </button>
    </form>
  );
}
