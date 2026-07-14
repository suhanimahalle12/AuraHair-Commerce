/** Shared shapes for seed data files — a subset of the model interfaces. */

export interface SeedSeo {
  metaTitle: string;
  metaDescription: string;
  focusKeyword: string;
  secondaryKeywords: string[];
  schemaType: string;
  quickAnswer: string;
  keyFacts: { label: string; value: string }[];
  faqEntries: { question: string; answer: string }[];
  citationSummary: string;
  entityLinks?: string[];
  lastFactCheckedAt: Date;
}

/** Every seeded page gets a real fact-checked date so the CMS starts healthy. */
export const FACT_CHECKED = new Date("2026-07-01T00:00:00.000Z");
