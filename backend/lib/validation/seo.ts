import { z } from "zod";

/** Zod mirror of the SeoAeoGeo sub-schema — shared by admin CRUD (Phase 5)
 *  and the SEO/AEO/GEO Control Center (Phase 6). All fields optional. */
export const seoSchema = z
  .object({
    metaTitle: z.string().max(120),
    metaDescription: z.string().max(320),
    focusKeyword: z.string().max(120),
    secondaryKeywords: z.array(z.string().max(80)).max(20),
    canonicalUrl: z.string().max(300),
    slug: z.string().max(120),
    noindex: z.boolean(),
    nofollow: z.boolean(),
    ogTitle: z.string().max(120),
    ogDescription: z.string().max(320),
    ogImage: z.string().max(500),
    twitterCard: z.string().max(40),
    twitterImage: z.string().max(500),
    schemaType: z.string().max(60),
    customJsonLd: z.record(z.unknown()).nullable(),
    quickAnswer: z.string().max(600),
    keyFacts: z.array(z.object({ label: z.string().max(80), value: z.string().max(200) })).max(12),
    faqEntries: z
      .array(z.object({ question: z.string().max(300), answer: z.string().max(2000) }))
      .max(20),
    citationSummary: z.string().max(1200),
    entityLinks: z.array(z.string().max(300)).max(20),
    lastFactCheckedAt: z.coerce.date().nullable(),
  })
  .partial();

export type SeoInput = z.infer<typeof seoSchema>;
