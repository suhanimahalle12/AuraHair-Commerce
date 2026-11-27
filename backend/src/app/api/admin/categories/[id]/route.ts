import { NextResponse } from "next/server";
import { connectDb } from "@backend/lib/db";
import { jsonError, parseBody, withErrorHandling } from "@/lib/api";
import { requireAdminApi } from "@/lib/admin/apiGuard";
import { CategoryModel } from "@backend/models";
import { z } from "zod";

export const dynamic = "force-dynamic";

const updateSchema = z.object({
  name: z.string().trim().min(1).optional(),
  slug: z.string().trim().min(1).optional(),
  description: z.string().optional(),
  parentCategory: z.string().optional(),
  image: z.string().optional(),
  seoTitle: z.string().optional(),
  metaDescription: z.string().optional(),
  seoUrl: z.string().optional(),
  status: z.enum(["active", "draft", "hidden"]).optional(),
  featured: z.boolean().optional(),
  displayOrder: z.number().optional(),
});

export const PATCH = withErrorHandling("admin/categories/update", async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
  const { response } = await requireAdminApi("admin");
  if (response) return response;

  const { id } = await params;
  const { data, response: bad } = await parseBody(request, updateSchema);
  if (bad) return bad;

  await connectDb();
  const category = await CategoryModel.findById(id);
  if (!category) return jsonError(404, "not_found", "Category not found");

  if (data.slug && data.slug.toLowerCase() !== category.slug) {
    const existing = await CategoryModel.findOne({ slug: data.slug.toLowerCase(), _id: { $ne: id } });
    if (existing) {
      return jsonError(409, "duplicate_slug", `Category slug "${data.slug}" already exists.`);
    }
    category.slug = data.slug.toLowerCase();
  }

  if (data.name !== undefined) category.name = data.name;
  if (data.description !== undefined) category.description = data.description;
  if (data.parentCategory !== undefined) category.parentCategory = data.parentCategory;
  if (data.image !== undefined) category.image = data.image;
  if (data.seoTitle !== undefined) category.seoTitle = data.seoTitle;
  if (data.metaDescription !== undefined) category.metaDescription = data.metaDescription;
  if (data.seoUrl !== undefined) category.seoUrl = data.seoUrl;
  if (data.status !== undefined) category.status = data.status;
  if (data.featured !== undefined) category.featured = data.featured;
  if (data.displayOrder !== undefined) category.displayOrder = data.displayOrder;

  await category.save();
  return NextResponse.json({ item: category });
});

export const DELETE = withErrorHandling("admin/categories/delete", async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
  const { response } = await requireAdminApi("admin");
  if (response) return response;

  const { id } = await params;
  await connectDb();
  await CategoryModel.findByIdAndDelete(id);
  return NextResponse.json({ success: true });
});
