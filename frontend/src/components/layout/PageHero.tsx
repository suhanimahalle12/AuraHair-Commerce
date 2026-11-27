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
    <header className="mb-16 flex flex-col items-center gap-5 text-center sm:mb-20">
      <Reveal className="flex flex-col items-center gap-5">
        <p className="font-body text-[10.5px] font-600 uppercase tracking-[0.36em] text-oj-gold-text">
          {eyebrow}
        </p>
        <h1 className="max-w-3xl font-display text-[clamp(38px,5.4vw,68px)] font-400 leading-[1.04] tracking-[-0.01em] text-oj-forest">
          {title}
        </h1>
        {intro ? (
          <p className="max-w-xl font-body text-[15px] font-300 leading-[1.8] text-oj-ink/75">
            {intro}
          </p>
        ) : null}
        {quickAnswer ? (
          <p className="mt-4 max-w-2xl rounded-[2px] border border-oj-taupe/40 border-l-oj-gold bg-white px-7 py-5 text-left font-body text-[14px] leading-[1.8] text-oj-ink [border-left-width:2px]">
            {quickAnswer}
          </p>
        ) : null}
      </Reveal>
    </header>
  );
}
