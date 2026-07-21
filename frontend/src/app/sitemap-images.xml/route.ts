import { buildImageEntries, imageSitemapXml } from "@/lib/sitemap";

export const dynamic = "force-dynamic";

/** Image sitemap for product photography (CLAUDE.md §7). */
export async function GET() {
  const entries = await buildImageEntries();
  return new Response(imageSitemapXml(entries), {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
}
