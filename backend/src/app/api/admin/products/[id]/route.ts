import { NextResponse } from "next/server";
import { Types } from "mongoose";
import { connectDb } from "@backend/lib/db";
import { jsonError, parseBody, withErrorHandling } from "@/lib/api";
import { requireAdminApi } from "@/lib/admin/apiGuard";
import { audit } from "@/lib/admin/audit";
import { revalidateStorefront } from "@/lib/admin/revalidate";
import { adminProductUpdateSchema } from "@/lib/validation/adminProduct";
import { ProductModel } from "@backend/models";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

const REF_FIELDS = ["ingredients", "concerns", "collections", "relatedProducts"] as const;

export const GET = withErrorHandling("admin/products/get", async (_request: Request, ctx: Ctx) => {
  const { user, response } = await requireAdminApi("admin");
  if (!user) return response;
  const { id } = await ctx.params;
  if (!Types.ObjectId.isValid(id)) return jsonError(404, "not_found", "Not found");

  await connectDb();
  const item = await ProductModel.findById(id).lean();
  if (!item) return jsonError(404, "not_found", "Not found");
  return NextResponse.json({ item });
});

export const PATCH = withErrorHandling("admin/products/update", async (request: Request, ctx: Ctx) => {
  const { user, response } = await requireAdminApi("admin");
  if (!user) return response;
  const { id } = await ctx.params;
  if (!Types.ObjectId.isValid(id)) return jsonError(404, "not_found", "Not found");

  const { data, response: bad } = await parseBody(request, adminProductUpdateSchema);
  if (bad) return bad;

  await connectDb();
  const doc = await ProductModel.findById(id);
  if (!doc) return jsonError(404, "not_found", "Not found");

  const payload = { ...(data as Record<string, unknown>) };
  for (const field of REF_FIELDS) {
    if (Array.isArray(payload[field])) {
      payload[field] = (payload[field] as string[]).map((v) => new Types.ObjectId(v));
    }
  }
  // Un-archive when a product is set back to active/draft.
  if (payload.status && payload.status !== "archived") payload.deletedAt = null;

  doc.set(payload);
  try {
    await doc.save();
  } catch (err) {
    if ((err as { code?: number }).code === 11000) {
      return jsonError(409, "duplicate", "A product with that slug or SKU already exists");
    }
    throw err;
  }

  await audit({
    actorId: user.id,
    actorEmail: user.email,
    action: "products.update",
    entityType: "Product",
    entityId: id,
    after: data,
  });
  revalidateStorefront();
  return NextResponse.json({ item: doc.toObject() });
});

/** Archive (soft delete) — history and order references stay intact. */
export const DELETE = withErrorHandling("admin/products/archive", async (_request: Request, ctx: Ctx) => {
  const { user, response } = await requireAdminApi("admin");
  if (!user) return response;
  const { id } = await ctx.params;
  if (!Types.ObjectId.isValid(id)) return jsonError(404, "not_found", "Not found");

  await connectDb();
  const doc = await ProductModel.findById(id);
  if (!doc) return jsonError(404, "not_found", "Not found");

  doc.set({ status: "archived", deletedAt: new Date() });
  await doc.save();
  await audit({
    actorId: user.id,
    actorEmail: user.email,
    action: "products.archive",
    entityType: "Product",
    entityId: id,
  });
  revalidateStorefront();
  return NextResponse.json({ ok: true });
});
