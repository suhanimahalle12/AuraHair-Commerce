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
    <section aria-label="At a glance" className="flex flex-col gap-5">
      {quickAnswer ? (
        <p className="rounded-[2px] border border-oj-taupe/40 border-l-oj-gold bg-white px-7 py-5 font-body text-[14px] leading-[1.8] text-oj-ink [border-left-width:2px]">
          {quickAnswer}
        </p>
      ) : null}
      {keyFacts.length > 0 ? (
        <dl className="grid grid-cols-2 gap-x-6 gap-y-5 rounded-[2px] border border-oj-taupe/40 bg-oj-pearl p-6 sm:grid-cols-4">
          {keyFacts.map((fact) => (
            <div key={fact.label}>
              <dt className="font-body text-[10px] font-600 uppercase tracking-[0.24em] text-oj-gold-text">
                {fact.label}
              </dt>
              <dd className="mt-1.5 font-body text-[13px] leading-relaxed text-oj-ink">{fact.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
    </section>
  );
}
