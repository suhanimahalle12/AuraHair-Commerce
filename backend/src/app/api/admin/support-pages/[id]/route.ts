import { NextResponse } from "next/server";
import { connectDb } from "@backend/lib/db";
import { jsonError, parseBody, withErrorHandling } from "@/lib/api";
import { requireAdminApi } from "@/lib/admin/apiGuard";
import { PolicyPageModel, slugify } from "@backend/models";
import { z } from "zod";

export const dynamic = "force-dynamic";

const updateSchema = z.object({
  title: z.string().trim().min(2, "Title is required").optional(),
  slug: z.string().trim().optional(),
  content: z.string().optional(),
  status: z.enum(["published", "draft"]).optional(),
  featuredImage: z.string().optional(),
  author: z.string().optional(),
  publishedAt: z.string().optional(),
  seoTitle: z.string().optional(),
  metaDescription: z.string().optional(),
  keywords: z.union([z.string(), z.array(z.string())]).optional(),
});

interface RouteParams {
  params: Promise<{ id: string }>;
}

export const GET = withErrorHandling("admin/support-pages/get", async (_req: Request, { params }: RouteParams) => {
  const gate = await requireAdminApi();
  if (gate.response) return gate.response;

  const { id } = await params;
  await connectDb();

  const item = await PolicyPageModel.findById(id).lean();
  if (!item) return jsonError(404, "not_found", "Support page not found.");

  return NextResponse.json({ item });
});

export const PATCH = withErrorHandling("admin/support-pages/update", async (request: Request, { params }: RouteParams) => {
  const gate = await requireAdminApi();
  if (gate.response) return gate.response;

  const { id } = await params;
  const { data, response: bad } = await parseBody(request, updateSchema);
  if (bad) return bad;

  await connectDb();
  const page = await PolicyPageModel.findById(id);
  if (!page) return jsonError(404, "not_found", "Support page not found.");

  if (data.title !== undefined) page.title = data.title;
  if (data.slug !== undefined && data.slug.trim()) {
    const newSlug = slugify(data.slug);
    if (newSlug !== page.slug) {
      const conflict = await PolicyPageModel.findOne({ slug: newSlug, _id: { $ne: id } });
      if (conflict) {
        return jsonError(409, "slug_conflict", `Slug '${newSlug}' is already used by another support page.`);
      }
      page.slug = newSlug;
    }
  }
  if (data.content !== undefined) page.content = data.content;
  if (data.status !== undefined) page.status = data.status;
  if (data.featuredImage !== undefined) page.featuredImage = data.featuredImage;
  if (data.author !== undefined) page.author = data.author;
  if (data.publishedAt !== undefined) page.publishedAt = data.publishedAt ? new Date(data.publishedAt) : new Date();

  if (!page.seo) page.seo = {} as NonNullable<typeof page.seo>;
  if (data.seoTitle !== undefined) page.seo.metaTitle = data.seoTitle;
  if (data.metaDescription !== undefined) page.seo.metaDescription = data.metaDescription;
  if (data.keywords !== undefined) {
    page.seo.secondaryKeywords = Array.isArray(data.keywords)
      ? data.keywords
      : typeof data.keywords === "string"
        ? data.keywords.split(",").map((k) => k.trim()).filter(Boolean)
        : [];
  }

  await page.save();

  return NextResponse.json({ item: page });
});

export const DELETE = withErrorHandling("admin/support-pages/delete", async (_req: Request, { params }: RouteParams) => {
  const gate = await requireAdminApi();
  if (gate.response) return gate.response;

  const { id } = await params;
  await connectDb();

  const deleted = await PolicyPageModel.findByIdAndDelete(id);
  if (!deleted) return jsonError(404, "not_found", "Support page not found.");

  return NextResponse.json({ success: true, deletedId: id });
});
