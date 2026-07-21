import { NextResponse } from "next/server";
import { Types } from "mongoose";
import { connectDb } from "@backend/lib/db";
import { jsonError, parseBody, withErrorHandling } from "@/lib/api";
import { requireAdminApi } from "@/lib/admin/apiGuard";
import { audit } from "@/lib/admin/audit";
import { revalidateStorefront } from "@/lib/admin/revalidate";
import { adminProductSchema } from "@/lib/validation/adminProduct";
import { ProductModel } from "@backend/models";

export const dynamic = "force-dynamic";

const REF_FIELDS = ["ingredients", "concerns", "collections", "relatedProducts"] as const;

function castRefs(data: Record<string, unknown>): Record<string, unknown> {
  const out = { ...data };
  for (const field of REF_FIELDS) {
    if (Array.isArray(out[field])) {
      out[field] = (out[field] as string[]).map((id) => new Types.ObjectId(id));
    }
  }
  return out;
}

export const GET = withErrorHandling("admin/products/list", async (request: Request) => {
  const { user, response } = await requireAdminApi("admin");
  if (!user) return response;

  const url = new URL(request.url);
  const q = url.searchParams.get("q")?.trim();
  const status = url.searchParams.get("status");
  const page = Math.max(1, Number(url.searchParams.get("page")) || 1);
  const limit = 50;

  await connectDb();
  const filter: Record<string, unknown> = {};
  if (status === "archived") filter.$or = [{ status: "archived" }, { deletedAt: { $ne: null } }];
  else {
    filter.deletedAt = null;
    if (status) filter.status = status;
  }
  if (q) {
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$and = [{ $or: [{ name: rx }, { slug: rx }, { "variants.sku": rx }] }];
  }

  const [items, total] = await Promise.all([
    ProductModel.find(filter)
      .sort({ updatedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .select("name slug status format minPricePaise variants ratingAvg ratingCount soldCount images updatedAt")
      .lean(),
    ProductModel.countDocuments(filter),
  ]);
  return NextResponse.json({ items, total, page, pageCount: Math.max(1, Math.ceil(total / limit)) });
});

export const POST = withErrorHandling("admin/products/create", async (request: Request) => {
  const { user, response } = await requireAdminApi("admin");
  if (!user) return response;

  const { data, response: bad } = await parseBody(request, adminProductSchema);
  if (bad) return bad;

  await connectDb();
  try {
    const doc = await ProductModel.create(castRefs(data as Record<string, unknown>));
    await audit({
      actorId: user.id,
      actorEmail: user.email,
      action: "products.create",
      entityType: "Product",
      entityId: String(doc._id),
      after: { name: data.name, variants: data.variants.length },
    });
    revalidateStorefront();
    return NextResponse.json({ item: doc.toObject() }, { status: 201 });
  } catch (err) {
    if ((err as { code?: number }).code === 11000) {
      return jsonError(409, "duplicate", "A product with that slug or SKU already exists");
    }
    throw err;
  }
});
