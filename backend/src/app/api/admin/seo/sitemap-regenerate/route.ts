import { NextResponse } from "next/server";
import { connectDb } from "@backend/lib/db";
import { withErrorHandling } from "@/lib/api";
import { requireAdminApi } from "@/lib/admin/apiGuard";
import { audit } from "@/lib/admin/audit";
import { revalidateStorefront } from "@/lib/admin/revalidate";
import { buildSitemapEntries } from "@/lib/sitemap";
import { SettingsModel } from "@backend/models";

export const dynamic = "force-dynamic";

/**
 * "Regenerate Sitemap Now" (§7A). The sitemap is always generated live from
 * the DB; this rebuilds it eagerly to report the URL count, stamps the
 * last-generated timestamp, and purges page caches.
 */
export const POST = withErrorHandling("admin/seo/sitemap-regenerate", async () => {
  const { user, response } = await requireAdminApi("admin");
  if (!user) return response;

  const entries = await buildSitemapEntries();
  await connectDb();
  const generatedAt = new Date();
  await SettingsModel.updateOne(
    { key: "store" },
    { $set: { sitemapLastGeneratedAt: generatedAt } },
    { upsert: true },
  );
  revalidateStorefront();

  await audit({
    actorId: user.id,
    actorEmail: user.email,
    action: "seo.sitemap-regenerate",
    entityType: "Settings",
    after: { urls: entries.length },
  });
  return NextResponse.json({ urls: entries.length, generatedAt });
});
