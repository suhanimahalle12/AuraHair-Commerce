import { StarIcon } from "@/components/ui/Icons";

export function RatingStars({
  rating,
  count,
  showCount = true,
}: {
  rating: number;
  count: number;
  showCount?: boolean;
}) {
  if (count === 0) return null;
  return (
    <span role="img" className="flex items-center justify-center gap-1.5" aria-label={`Rated ${rating} out of 5 from ${count} reviews`}>
      <span className="flex gap-0.5 text-oj-gold">
        {[1, 2, 3, 4, 5].map((i) => (
          <StarIcon key={i} filled={i <= Math.round(rating)} />
        ))}
      </span>
      {showCount ? (
        <span className="font-body text-[11px] tracking-[0.04em] text-oj-muted">
          {rating.toFixed(1)} ({count})
        </span>
      ) : null}
    </span>
  );
}
