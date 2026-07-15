import { Reveal } from "@/components/ui/Reveal";

/** Editorial page header used across content pages — one shape, learned once. */
export function PageHero({
  eyebrow,
  title,
  intro,
  quickAnswer,
}: {
  eyebrow: string;
  title: string;
  intro?: string | null;
  /** AEO quick answer (CLAUDE.md §7): rendered as plain, extractable text. */
  quickAnswer?: string | null;
}) {
  return (
    <header className="mb-14 flex flex-col items-center gap-4 text-center">
      <Reveal className="flex flex-col items-center gap-4">
        <p className="font-body text-[11px] font-600 uppercase tracking-[0.42em] text-oj-gold-text">
          {eyebrow}
        </p>
        <h1 className="max-w-2xl font-display text-4xl font-500 leading-tight text-oj-forest sm:text-5xl">
          {title}
        </h1>
        {intro ? (
          <p className="max-w-xl font-body text-sm font-300 leading-relaxed text-oj-ink/70">
            {intro}
          </p>
        ) : null}
        {quickAnswer ? (
          <p className="mt-2 max-w-2xl border-l-2 border-oj-gold bg-white/40 px-6 py-4 text-left font-body text-sm leading-relaxed text-oj-ink">
            {quickAnswer}
          </p>
        ) : null}
      </Reveal>
    </header>
  );
}
