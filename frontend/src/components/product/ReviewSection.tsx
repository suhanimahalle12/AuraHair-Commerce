import { Reveal } from "@/components/ui/Reveal";
import { WriteReviewForm } from "@/components/product/WriteReviewForm";

/** Actual star rendering (★★★☆☆ for 3) instead of a hardcoded ★★★★★ string. */
function Stars({ rating, className }: { rating: number; className: string }) {
  const filled = Math.min(5, Math.max(0, Math.round(rating)));
  return (
    <span role="img" aria-label={`${rating.toFixed(1)} out of 5 stars`} className={className}>
      <span className="text-oj-gold-light">{"★".repeat(filled)}</span>
      <span className="text-oj-forest/20">{"★".repeat(5 - filled)}</span>
    </span>
  );
}

interface ReviewData {
  _id: unknown;
  rating: number;
  title?: string | null;
  body: string;
  authorName: string;
  verifiedPurchase?: boolean;
}

interface ReviewSectionProps {
  productName: string;
  productSlug: string;
  ratingAvg: number;
  ratingCount: number;
  reviews: ReviewData[];
}

/**
 * Full review section with reference-accurate rating breakdown bars
 * and review card grid.
 */
export function ReviewSection({
  productName,
  productSlug,
  ratingAvg,
  ratingCount,
  reviews,
}: ReviewSectionProps) {
  // Build rating bar distribution from reviews
  const dist: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  for (const r of reviews) {
    const key = Math.round(r.rating);
    if (key >= 1 && key <= 5) dist[key] = (dist[key] ?? 0) + 1;
  }

  const bars = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: dist[star] ?? 0,
    pct:
      ratingCount > 0
        ? `${Math.round(((dist[star] ?? 0) / ratingCount) * 100)}%`
        : "0%",
  }));

  return (
    <section
      aria-labelledby="reviews-heading"
      className="mx-auto max-w-[1080px] px-6 py-[clamp(56px,8vw,100px)]"
    >
      {/* Header row */}
      <div className="mb-12 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-body text-[11px] font-600 uppercase tracking-[0.24em] text-oj-gold-text mb-3">
            Loved & Reviewed
          </p>
          <h2
            id="reviews-heading"
            className="font-display font-500 leading-none text-oj-forest text-[clamp(34px,4.5vw,56px)]"
          >
            {ratingCount > 0
              ? `${ratingAvg.toFixed(1)} from ${ratingCount.toLocaleString()} reviews`
              : "Kept rituals"}
          </h2>
        </div>
        <WriteReviewForm slug={productSlug} />
      </div>

      {ratingCount > 0 ? (
        <div className="grid gap-12 lg:grid-cols-[0.7fr_1.3fr] items-start">
          {/* Rating breakdown */}
          <div>
            <div className="font-display text-[clamp(56px,8vw,84px)] leading-none text-oj-forest">
              {ratingAvg.toFixed(1)}
            </div>
            <Stars rating={ratingAvg} className="mt-1.5 block tracking-[3px] text-[18px]" />
            <div className="mt-2 font-body text-[13px] text-oj-ink/50">
              Based on {ratingCount} verified reviews
            </div>
            {/* Distribution bars */}
            <div className="mt-6 flex flex-col gap-2">
              {bars.map((rb) => (
                <div key={rb.star} className="flex items-center gap-2.5 font-body text-[12px] text-oj-ink/50">
                  <span className="w-7">{rb.star}★</span>
                  <div className="flex-1 h-1.5 rounded-full bg-oj-sand overflow-hidden">
                    <div
                      className="h-full rounded-full bg-oj-gold-light"
                      style={{ width: rb.pct }}
                    />
                  </div>
                  <span className="w-7 text-right">{rb.pct}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Review cards */}
          <div className="flex flex-col gap-5">
            {reviews.map((review) => (
              <Reveal key={String(review._id)}>
                <article className="rounded-2xl border border-oj-forest/10 bg-[#FBF8F1] p-7">
                  <div className="flex items-center justify-between">
                    <Stars rating={review.rating} className="tracking-[2px] text-[14px]" />
                    {review.verifiedPurchase ? (
                      <span className="rounded-full bg-[#EDE4D2] px-2.5 py-1 font-body text-[9px] font-700 uppercase tracking-[0.18em] text-[#6E7B3D]">
                        Verified
                      </span>
                    ) : null}
                  </div>
                  {review.title ? (
                    <h3 className="mt-3 font-display text-[21px] leading-[1.4] text-oj-forest">
                      {review.title}
                    </h3>
                  ) : null}
                  <p className="mt-2.5 font-body text-sm font-300 leading-[1.6] text-oj-ink/80">
                    {review.body}
                  </p>
                  <p className="mt-3.5 font-body text-[12px] tracking-[0.06em] text-oj-ink/50">
                    {review.authorName}
                  </p>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      ) : (
        <p className="font-body text-sm font-300 text-oj-ink/60">
          No reviews yet — {productName} is waiting for its first keeper.
        </p>
      )}
    </section>
  );
}
