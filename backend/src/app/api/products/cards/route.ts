import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDb } from "@backend/lib/db";
import { parseBody, withErrorHandling } from "@/lib/api";
import { toProductCard } from "@/lib/catalog";
import { ProductModel } from "@backend/models";

export const dynamic = "force-dynamic";

const cardsSchema = z.object({
  slugs: z.array(z.string().min(1)).max(24),
});

/** Card data for client-held slug lists (guest wishlist, recently viewed). */
export const POST = withErrorHandling("products/cards", async (request: Request) => {
  const { data, response } = await parseBody(request, cardsSchema);
  if (response) return response;

  await connectDb();
  const products = await ProductModel.find({
    slug: { $in: data.slugs },
    status: "active",
    deletedAt: null,
  })
    .select("name slug format shortDescription images variants ratingAvg ratingCount minPricePaise")
    .lean();

  // Preserve the caller's ordering (recently-viewed order matters).
  const bySlug = new Map(products.map((p) => [p.slug, toProductCard(p)]));
  return NextResponse.json({
    cards: data.slugs.map((s) => bySlug.get(s)).filter(Boolean),
  });
});
