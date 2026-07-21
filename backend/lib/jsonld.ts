import { env } from "@/lib/env";
import type { SeoAeoGeo } from "@backend/models/seoAeoGeo";
import type { Product } from "@backend/models/Product";
import type { Settings } from "@backend/models/Settings";

/**
 * The ONE JSON-LD source of truth (CLAUDE.md §7): used by storefront pages
 * at render time AND by the Control Center's live preview, so what the owner
 * previews is exactly what crawlers receive. All server-side — AI crawlers
 * don't run JS.
 */

type Graph = Record<string, unknown>;

function site(): string {
  return env().NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
}

export function organizationJsonLd(
  settings: Partial<Settings> | null,
  extraSameAs: string[] = [],
): Graph {
  const social = settings?.social ?? {};
  const sameAs = [
    ...new Set(
      [
        social.instagram,
        social.facebook,
        social.youtube,
        social.x,
        social.pinterest,
        settings?.googleBusinessProfileUrl,
        ...extraSameAs,
      ].filter((s): s is string => Boolean(s)),
    ),
  ];
  const address = settings?.address;
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${site()}/#organization`,
    name: settings?.storeName ?? "OJAS",
    legalName: settings?.legalName,
    description: settings?.brandFacts?.oneLiner,
    url: site(),
    email: settings?.supportEmail,
    telephone: settings?.phone,
    ...(address?.city
      ? {
          address: {
            "@type": "PostalAddress",
            streetAddress: [address.line1, address.line2].filter(Boolean).join(", "),
            addressLocality: address.city,
            addressRegion: address.state,
            postalCode: address.postalCode,
            addressCountry: address.country ?? "IN",
          },
        }
      : {}),
    ...(sameAs.length > 0 ? { sameAs } : {}),
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]): Graph {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: `${site()}${item.path}`,
    })),
  };
}

export function faqPageJsonLd(entries: { question: string; answer: string }[]): Graph | null {
  if (!entries || entries.length === 0) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: entries.map((e) => ({
      "@type": "Question",
      name: e.question,
      acceptedAnswer: { "@type": "Answer", text: e.answer },
    })),
  };
}

type LeanProduct = Pick<
  Product,
  "name" | "slug" | "shortDescription" | "images" | "variants" | "ratingAvg" | "ratingCount"
> & { fullIngredientsList?: string };

export function productJsonLd(product: LeanProduct, seo: Partial<SeoAeoGeo> | undefined, settings: Partial<Settings> | null): Graph {
  const url = `${site()}/products/${product.slug}`;
  const prices = product.variants.map((v) => v.pricePaise / 100);
  const anySellable = product.variants.some((v) => v.stockOnHand - (v.stockReserved ?? 0) > 0);
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: seo?.metaDescription || product.shortDescription,
    url,
    image: product.images.map((i) => (i.url.startsWith("http") ? i.url : `${site()}${i.url}`)),
    sku: product.variants[0]?.sku,
    brand: { "@type": "Brand", name: settings?.storeName ?? "OJAS" },
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: "INR",
      lowPrice: Math.min(...prices).toFixed(2),
      highPrice: Math.max(...prices).toFixed(2),
      offerCount: product.variants.length,
      availability: anySellable ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      url,
    },
    ...(product.ratingCount > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: product.ratingAvg,
            reviewCount: product.ratingCount,
            bestRating: 5,
            worstRating: 1,
          },
        }
      : {}),
  };
}

export function articleJsonLd(post: {
  title: string;
  slug: string;
  excerpt?: string;
  publishedAt?: Date | null;
  updatedAt?: Date;
  author: { name: string };
  featuredImage?: { url: string } | null;
  seo?: Partial<SeoAeoGeo>;
}): Graph {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.seo?.metaDescription || post.excerpt,
    url: `${site()}/journal/${post.slug}`,
    ...(post.featuredImage?.url
      ? { image: post.featuredImage.url.startsWith("http") ? post.featuredImage.url : `${site()}${post.featuredImage.url}` }
      : {}),
    ...(post.publishedAt ? { datePublished: new Date(post.publishedAt).toISOString() } : {}),
    ...(post.updatedAt ? { dateModified: new Date(post.updatedAt).toISOString() } : {}),
    author: { "@type": "Person", name: post.author.name },
    publisher: { "@id": `${site()}/#organization` },
  };
}

export function webPageJsonLd(params: { name: string; path: string; description?: string; schemaType?: string }): Graph {
  return {
    "@context": "https://schema.org",
    "@type": params.schemaType && params.schemaType !== "WebPage" ? params.schemaType : "WebPage",
    name: params.name,
    url: `${site()}${params.path}`,
    ...(params.description ? { description: params.description } : {}),
  };
}

/**
 * Composes the page's graphs. `customJsonLd` (advanced override) replaces the
 * PRIMARY graph only — breadcrumbs/FAQ stay, so an override can't silently
 * drop them (DECISIONS.md).
 */
export function composePageJsonLd(params: {
  primary: Graph | null;
  seo?: Partial<SeoAeoGeo> | null;
  breadcrumbs?: { name: string; path: string }[];
  extras?: (Graph | null)[];
}): Graph[] {
  const custom =
    params.seo?.customJsonLd && Object.keys(params.seo.customJsonLd).length > 0
      ? ({ "@context": "https://schema.org", ...params.seo.customJsonLd } as Graph)
      : null;
  const graphs: (Graph | null)[] = [
    custom ?? params.primary,
    params.breadcrumbs && params.breadcrumbs.length > 0 ? breadcrumbJsonLd(params.breadcrumbs) : null,
    faqPageJsonLd(params.seo?.faqEntries ?? []),
    ...(params.extras ?? []),
  ];
  return graphs.filter((g): g is Graph => g !== null);
}
