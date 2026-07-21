import { NextResponse } from "next/server";
import { z } from "zod";
import { Types } from "mongoose";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { connectDb } from "@backend/lib/db";
import { jsonError, parseBody, withErrorHandling } from "@/lib/api";
import { toProductCard } from "@/lib/catalog";
import { ProductModel, WishlistModel } from "@backend/models";

export const dynamic = "force-dynamic";

const CARD_FIELDS =
  "name slug format shortDescription images variants ratingAvg ratingCount minPricePaise";

async function wishlistCards(userId: string) {
  await connectDb();
  const wishlist = await WishlistModel.findOne({ user: new Types.ObjectId(userId) })
    .populate({ path: "items.product", match: { status: "active", deletedAt: null }, select: CARD_FIELDS })
    .lean();
  const items = (wishlist?.items ?? [])
    .filter((i) => i.product)
    .map((i) => toProductCard(i.product as unknown as Parameters<typeof toProductCard>[0]));
  return items;
}

/** Server wishlist for members; guests keep theirs in localStorage until login. */
export const GET = withErrorHandling("wishlist/get", async () => {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return jsonError(401, "unauthenticated", "Sign in to sync your wishlist");
  return NextResponse.json({ cards: await wishlistCards(session.user.id) });
});

const toggleSchema = z.object({ slug: z.string().min(1) });

export const POST = withErrorHandling("wishlist/add", async (request: Request) => {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return jsonError(401, "unauthenticated", "Sign in to sync your wishlist");

  const { data, response } = await parseBody(request, toggleSchema);
  if (response) return response;

  await connectDb();
  const product = await ProductModel.findOne({ slug: data.slug, status: "active", deletedAt: null })
    .select("_id")
    .lean();
  if (!product) return jsonError(404, "product_not_found", "Product not found");

  const userId = new Types.ObjectId(session.user.id);
  await WishlistModel.updateOne(
    { user: userId },
    { $setOnInsert: { user: userId } },
    { upsert: true },
  );
  await WishlistModel.updateOne(
    { user: userId, "items.product": { $ne: product._id } },
    { $push: { items: { product: product._id, addedAt: new Date() } } },
  );
  return NextResponse.json({ cards: await wishlistCards(session.user.id) }, { status: 201 });
});

export const DELETE = withErrorHandling("wishlist/remove", async (request: Request) => {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return jsonError(401, "unauthenticated", "Sign in to sync your wishlist");

  const slug = new URL(request.url).searchParams.get("slug");
  if (!slug) return jsonError(400, "validation_error", "slug query parameter is required");

  await connectDb();
  const product = await ProductModel.findOne({ slug }).select("_id").lean();
  if (product) {
    await WishlistModel.updateOne(
      { user: new Types.ObjectId(session.user.id) },
      { $pull: { items: { product: product._id } } },
    );
  }
  return NextResponse.json({ cards: await wishlistCards(session.user.id) });
});
