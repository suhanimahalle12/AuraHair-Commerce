"use client";

import { AField, AInput, ATextArea, TagInput } from "@/components/admin/kit";

interface SeoValue {
  metaTitle?: string;
  metaDescription?: string;
  focusKeyword?: string;
  secondaryKeywords?: string[];
  slug?: string;
  quickAnswer?: string;
  [key: string]: unknown;
}

/**
 * Per-page SEO basics used inside content editors (CLAUDE.md §4 Products/CMS).
 * The full tabbed editor with previews lives in the Phase 6 Control Center;
 * both write the same SeoAeoGeo sub-document.
 */
export function SeoFields({
  seo,
  onChange,
}: {
  seo: SeoValue | undefined;
  onChange: (next: SeoValue) => void;
}) {
  const value = seo ?? {};
  const set = (patch: Partial<SeoValue>) => onChange({ ...value, ...patch });

  return (
    <details className="border border-oj-forest/15 bg-white/40 p-4">
      <summary className="cursor-pointer font-body text-[11px] font-700 uppercase tracking-[0.2em] text-oj-gold">
        SEO basics (full editor in the Control Center)
      </summary>
      <div className="mt-4 flex flex-col gap-4">
        <AField label="Meta title" hint={`${value.metaTitle?.length ?? 0}/60 characters`}>
          <AInput value={value.metaTitle ?? ""} onChange={(e) => set({ metaTitle: e.target.value })} />
        </AField>
        <AField label="Meta description" hint={`${value.metaDescription?.length ?? 0}/155 characters`}>
          <ATextArea rows={2} value={value.metaDescription ?? ""} onChange={(e) => set({ metaDescription: e.target.value })} />
        </AField>
        <div className="flex flex-wrap gap-4">
          <AField label="Focus keyword">
            <AInput value={value.focusKeyword ?? ""} onChange={(e) => set({ focusKeyword: e.target.value })} />
          </AField>
        </div>
        <AField label="Secondary keywords">
          <TagInput values={value.secondaryKeywords ?? []} onChange={(v) => set({ secondaryKeywords: v })} />
        </AField>
        <AField label="Quick answer (what AI engines will quote)">
          <ATextArea rows={3} value={value.quickAnswer ?? ""} onChange={(e) => set({ quickAnswer: e.target.value })} />
        </AField>
      </div>
    </details>
  );
}
