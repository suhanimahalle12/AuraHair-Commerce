import { NextResponse } from "next/server";
import { Types } from "mongoose";
import { connectDb } from "@backend/lib/db";
import { jsonError, withErrorHandling } from "@/lib/api";
import { requireAdminApi } from "@/lib/admin/apiGuard";
import { loadSeoPage, SeoPageNotFound, type SeoPageType } from "@/lib/admin/seoCenter";
import {
  articleJsonLd,
  composePageJsonLd,
  organizationJsonLd,
  productJsonLd,
  webPageJsonLd,
} from "@/lib/jsonld";
import { BlogPostModel, ProductModel, SettingsModel } from "@backend/models";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ type: string; id: string }> };

/**
 * Live JSON-LD preview (§7A Structured Data tab) — built by the SAME
 * composer the storefront renders with, so preview === reality.
 */
export const GET = withErrorHandling("admin/seo/jsonld-preview", async (_request: Request, ctx: Ctx) => {
  const { user, response } = await requireAdminApi("admin");
  if (!user) return response;
  const { type, id } = await ctx.params;

  let page;
  try {
    page = await loadSeoPage(type as SeoPageType, id);
  } catch (err) {
    if (err instanceof SeoPageNotFound) return jsonError(404, "not_found", "Page not found");
    throw err;
  }

  await connectDb();
  const settings = await SettingsModel.findOne({ key: "store" }).lean();

  let primary: Record<string, unknown> | null;
  if (type === "product") {
    const product = await ProductModel.findById(new Types.ObjectId(id)).lean();
    primary = product ? productJsonLd(product, page.seo, settings) : null;
  } else if (type === "post") {
    const post = await BlogPostModel.findById(new Types.ObjectId(id)).lean();
    primary = post ? articleJsonLd(post) : null;
  } else if (type === "system" && id === "home") {
    primary = organizationJsonLd(settings, page.seo.entityLinks ?? []);
  } else {
    primary = webPageJsonLd({
      name: page.seo.metaTitle || page.descriptor.label,
      path: page.descriptor.path,
      description: page.seo.metaDescription,
      schemaType: page.seo.schemaType,
    });
  }

  const breadcrumbs =
    page.descriptor.path === "/"
      ? []
      : [{ name: "Home", path: "/" }, { name: page.descriptor.label, path: page.descriptor.path }];

  return NextResponse.json({
    graphs: composePageJsonLd({ primary, seo: page.seo, breadcrumbs }),
  });
});
