import { buildSitemapEntries, sitemapXml } from "@/lib/sitemap";

export const dynamic = "force-dynamic";

/** Dynamic sitemap generated from live DB content on every request. */
export async function GET() {
  const entries = await buildSitemapEntries();
  return new Response(sitemapXml(entries), {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
}
