import { connectDb } from "@backend/lib/db";
import { env } from "@/lib/env";
import {
  BlogPostModel,
  CollectionModel,
  ConcernModel,
  IngredientModel,
  PolicyPageModel,
  ProductModel,
} from "@backend/models";

/** Dynamic sitemap sources (CLAUDE.md §7) — always generated from live DB. */

export interface SitemapEntry {
  path: string;
  lastmod?: Date;
  priority: number;
}

export interface ImageEntry {
  path: string;
  images: { url: string; title: string }[];
}

const STATIC_PATHS: { path: string; priority: number }[] = [
  { path: "/", priority: 1 },
  { path: "/shop", priority: 0.9 },
  { path: "/collections", priority: 0.7 },
  { path: "/concerns", priority: 0.7 },
  { path: "/ingredients", priority: 0.7 },
  { path: "/ritual", priority: 0.7 },
  { path: "/journal", priority: 0.7 },
  { path: "/rewards", priority: 0.5 },
  { path: "/faq", priority: 0.5 },
  { path: "/contact", priority: 0.5 },
  { path: "/track-order", priority: 0.3 },
];

export async function buildSitemapEntries(): Promise<SitemapEntry[]> {
  await connectDb();
  const [products, collections, concerns, ingredients, posts, policies] = await Promise.all([
    ProductModel.find({ status: "active", deletedAt: null, "seo.noindex": { $ne: true } })
      .select("slug updatedAt")
      .lean(),
    CollectionModel.find({ status: "published", "seo.noindex": { $ne: true } }).select("slug updatedAt").lean(),
    ConcernModel.find({ status: "published", "seo.noindex": { $ne: true } }).select("slug updatedAt").lean(),
    IngredientModel.find({ status: "published", "seo.noindex": { $ne: true } }).select("slug updatedAt").lean(),
    BlogPostModel.find({ status: "published", deletedAt: null, "seo.noindex": { $ne: true } })
      .select("slug updatedAt")
      .lean(),
    PolicyPageModel.find({}).select("slug updatedAt").lean(),
  ]);

  return [
    ...STATIC_PATHS.map((s) => ({ ...s })),
    ...products.map((d) => ({ path: `/products/${d.slug}`, lastmod: d.updatedAt, priority: 0.8 })),
    ...collections.map((d) => ({ path: `/collections/${d.slug}`, lastmod: d.updatedAt, priority: 0.7 })),
    ...concerns.map((d) => ({ path: `/concerns/${d.slug}`, lastmod: d.updatedAt, priority: 0.7 })),
    ...ingredients.map((d) => ({ path: `/ingredients/${d.slug}`, lastmod: d.updatedAt, priority: 0.6 })),
    ...posts.map((d) => ({ path: `/journal/${d.slug}`, lastmod: d.updatedAt, priority: 0.6 })),
    ...policies.map((d) => ({ path: `/policies/${d.slug}`, lastmod: d.updatedAt, priority: 0.3 })),
  ];
}

export async function buildImageEntries(): Promise<ImageEntry[]> {
  await connectDb();
  const products = await ProductModel.find({ status: "active", deletedAt: null })
    .select("slug name images")
    .lean();
  const siteUrl = env().NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  return products
    .filter((p) => p.images.length > 0)
    .map((p) => ({
      path: `/products/${p.slug}`,
      images: p.images.map((img) => ({
        url: img.url.startsWith("http") ? img.url : `${siteUrl}${img.url}`,
        title: img.alt || p.name,
      })),
    }));
}

function esc(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function sitemapXml(entries: SitemapEntry[]): string {
  const siteUrl = env().NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const urls = entries
    .map(
      (e) =>
        `  <url>\n    <loc>${esc(`${siteUrl}${e.path}`)}</loc>\n${
          e.lastmod ? `    <lastmod>${new Date(e.lastmod).toISOString().slice(0, 10)}</lastmod>\n` : ""
        }    <priority>${e.priority.toFixed(1)}</priority>\n  </url>`,
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

export function imageSitemapXml(entries: ImageEntry[]): string {
  const siteUrl = env().NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const urls = entries
    .map(
      (e) =>
        `  <url>\n    <loc>${esc(`${siteUrl}${e.path}`)}</loc>\n${e.images
          .map(
            (img) =>
              `    <image:image>\n      <image:loc>${esc(img.url)}</image:loc>\n      <image:title>${esc(img.title)}</image:title>\n    </image:image>`,
          )
          .join("\n")}\n  </url>`,
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls}\n</urlset>\n`;
}
