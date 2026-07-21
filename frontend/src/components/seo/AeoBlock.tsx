import type { SeoAeoGeo } from "@backend/models/seoAeoGeo";

/**
 * Visible AEO content (CLAUDE.md §7): the quick answer and key facts are
 * rendered as plain, extractable, server-side text — exactly what answer
 * engines lift into summaries.
 */
export function AeoBlock({ seo }: { seo: Partial<SeoAeoGeo> | null | undefined }) {
  const quickAnswer = seo?.quickAnswer;
  const keyFacts = seo?.keyFacts ?? [];
  if (!quickAnswer && keyFacts.length === 0) return null;

  return (
    <section aria-label="At a glance" className="flex flex-col gap-4">
      {quickAnswer ? (
        <p className="border-l-2 border-oj-gold bg-white/40 px-6 py-4 font-body text-sm leading-relaxed text-oj-ink">
          {quickAnswer}
        </p>
      ) : null}
      {keyFacts.length > 0 ? (
        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 border border-oj-forest/10 bg-white/30 p-5 sm:grid-cols-4">
          {keyFacts.map((fact) => (
            <div key={fact.label}>
              <dt className="font-body text-[10px] font-700 uppercase tracking-[0.16em] text-oj-forest/80">
                {fact.label}
              </dt>
              <dd className="mt-0.5 font-body text-xs leading-relaxed text-oj-ink">{fact.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
    </section>
  );
}
