import { NextResponse } from "next/server";
import { z } from "zod";
import { jsonError, parseBody, withErrorHandling } from "@/lib/api";
import { requireAdminApi } from "@/lib/admin/apiGuard";
import { audit } from "@/lib/admin/audit";
import { revalidateStorefront } from "@/lib/admin/revalidate";
import {
  computeChecklist,
  loadSeoPage,
  PublishGateError,
  saveSeoPage,
  SeoPageNotFound,
  type SeoPageType,
} from "@/lib/admin/seoCenter";
import { seoSchema } from "@/lib/validation/seo";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ type: string; id: string }> };

const PAGE_TYPES = ["system", "product", "collection", "concern", "ingredient", "post", "faq", "policy"];

export const GET = withErrorHandling("admin/seo/page", async (_request: Request, ctx: Ctx) => {
  const { user, response } = await requireAdminApi("support");
  if (!user) return response;
  const { type, id } = await ctx.params;
  if (!PAGE_TYPES.includes(type)) return jsonError(404, "not_found", "Unknown page type");

  try {
    const page = await loadSeoPage(type as SeoPageType, id);
    return NextResponse.json({ ...page, checklist: computeChecklist(page.seo) });
  } catch (err) {
    if (err instanceof SeoPageNotFound) return jsonError(404, "not_found", "Page not found");
    throw err;
  }
});

const saveSchema = z.object({
  seo: seoSchema,
  publish: z.boolean().optional(),
});

/** Every Control Center field writes to the real SeoAeoGeo sub-document (§7A). */
export const PUT = withErrorHandling("admin/seo/page/save", async (request: Request, ctx: Ctx) => {
  const { user, response } = await requireAdminApi("manager");
  if (!user) return response;
  const { type, id } = await ctx.params;
  if (!PAGE_TYPES.includes(type)) return jsonError(404, "not_found", "Unknown page type");

  const { data, response: bad } = await parseBody(request, saveSchema);
  if (bad) return bad;

  try {
    await saveSeoPage({
      type: type as SeoPageType,
      id,
      seo: data.seo,
      publish: data.publish,
      actorId: user.id,
    });
  } catch (err) {
    if (err instanceof SeoPageNotFound) return jsonError(404, "not_found", "Page not found");
    if (err instanceof PublishGateError) {
      return jsonError(422, "fact_check_required", err.message, {
        lastFactCheckedAt: "Set the fact-check date first",
      });
    }
    throw err;
  }

  await audit({
    actorId: user.id,
    actorEmail: user.email,
    action: "seo.save",
    entityType: `seo:${type}`,
    after: { id, publish: Boolean(data.publish), fields: Object.keys(data.seo) },
  });
  revalidateStorefront();

  const page = await loadSeoPage(type as SeoPageType, id);
  return NextResponse.json({ ...page, checklist: computeChecklist(page.seo) });
});
