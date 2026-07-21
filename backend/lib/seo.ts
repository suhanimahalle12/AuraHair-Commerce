import type { Metadata } from "next";
import { env } from "@/lib/env";
import type { SeoAeoGeo } from "@backend/models/seoAeoGeo";

/**
 * The ONE place SeoAeoGeo documents become Next.js Metadata (CLAUDE.md §7:
 * zero hardcoded meta tags — every page routes through here with sane
 * fallbacks for blank fields). JSON-LD rendering lands in Phase 6.
 */

export interface SeoFallback {
  title: string;
  description: string;
  /** Path for canonical URL, e.g. "/products/amla-oil". */
  path: string;
  image?: string;
}

export function seoToMetadata(seo: Partial<SeoAeoGeo> | null | undefined, fallback: SeoFallback): Metadata {
  const site = env().NEXT_PUBLIC_SITE_URL;
  const title = seo?.metaTitle || fallback.title;
  const description = seo?.metaDescription || fallback.description;
  const canonical = seo?.canonicalUrl || `${site}${fallback.path}`;
  const ogImage = seo?.ogImage || fallback.image;
  const twitterImage = seo?.twitterImage || ogImage;

  return {
    title,
    description,
    keywords: [seo?.focusKeyword, ...(seo?.secondaryKeywords ?? [])].filter(
      (k): k is string => Boolean(k),
    ),
    alternates: { canonical },
    robots: {
      index: !seo?.noindex,
      follow: !seo?.nofollow,
    },
    openGraph: {
      title: seo?.ogTitle || title,
      description: seo?.ogDescription || description,
      url: canonical,
      siteName: "OJAS — Ayurvedic Atelier",
      ...(ogImage ? { images: [{ url: ogImage.startsWith("http") ? ogImage : `${site}${ogImage}` }] } : {}),
    },
    twitter: {
      card: seo?.twitterCard === "summary" ? "summary" : "summary_large_image",
      title: seo?.ogTitle || title,
      description: seo?.ogDescription || description,
      ...(twitterImage
        ? { images: [twitterImage.startsWith("http") ? twitterImage : `${site}${twitterImage}`] }
        : {}),
    },
  };
}
