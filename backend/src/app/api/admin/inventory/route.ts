import { NextResponse } from "next/server";
import { z } from "zod";
import { Types } from "mongoose";
import { connectDb } from "@backend/lib/db";
import { jsonError, parseBody, withErrorHandling } from "@/lib/api";
import { requireAdminApi } from "@/lib/admin/apiGuard";
import { audit } from "@/lib/admin/audit";
import { revalidateStorefront } from "@/lib/admin/revalidate";
import { ProductModel } from "@backend/models";

export const dynamic = "force-dynamic";

const LOW_STOCK_THRESHOLD = 10;

/** Flattened stock view across all variants; ?low=1 filters the low-stock report. */
export const GET = withErrorHandling("admin/inventory/list", async (request: Request) => {
  const { user, response } = await requireAdminApi("admin");
  if (!user) return response;

  const low = new URL(request.url).searchParams.get("low") === "1";
  await connectDb();
  const products = await ProductModel.find({ deletedAt: null })
    .sort({ name: 1 })
    .select("name slug variants")
    .lean();

  const rows = products.flatMap((p) =>
    p.variants.map((v) => ({
      productId: String(p._id),
      productName: p.name,
      slug: p.slug,
      sku: v.sku,
      label: v.label,
      stockOnHand: v.stockOnHand,
      stockReserved: v.stockReserved,
      sellable: Math.max(0, v.stockOnHand - v.stockReserved),
      low: v.stockOnHand - v.stockReserved < LOW_STOCK_THRESHOLD,
    })),
  );
  return NextResponse.json({ items: low ? rows.filter((r) => r.low) : rows });
});

const adjustSchema = z.object({
  productId: z.string().regex(/^[0-9a-f]{24}$/i),
  sku: z.string().min(1).transform((s) => s.toUpperCase()),
  delta: z.number().int().min(-10_000).max(10_000).refine((d) => d !== 0, "Delta can't be zero"),
  reason: z.string().trim().min(3, "A reason is required for the audit trail").max(300),
});

/** Manual stock adjustment WITH audit log (CLAUDE.md §4 Inventory). Manager+. */
export const POST = withErrorHandling("admin/inventory/adjust", async (request: Request) => {
  const { user, response } = await requireAdminApi("admin");
  if (!user) return response;

  const { data, response: bad } = await parseBody(request, adjustSchema);
  if (bad) return bad;

  await connectDb();
  const product = await ProductModel.findById(new Types.ObjectId(data.productId));
  const variant = product?.variants.find((v) => v.sku === data.sku);
  if (!product || !variant) return jsonError(404, "not_found", "Variant not found");

  const before = variant.stockOnHand;
  const after = before + data.delta;
  if (after < 0) {
    return jsonError(409, "negative_stock", `That would take ${data.sku} below zero (${before} on hand)`);
  }

  variant.stockOnHand = after;
  await product.save();

  await audit({
    actorId: user.id,
    actorEmail: user.email,
    action: "inventory.adjust",
    entityType: "Product",
    entityId: data.productId,
    before: { sku: data.sku, stockOnHand: before },
    after: { sku: data.sku, stockOnHand: after, reason: data.reason },
  });
  revalidateStorefront();
  return NextResponse.json({ sku: data.sku, stockOnHand: after });
});
