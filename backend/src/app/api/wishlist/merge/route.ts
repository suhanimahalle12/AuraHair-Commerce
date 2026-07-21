import { NextResponse } from "next/server";
import { z } from "zod";
import { Types } from "mongoose";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { connectDb } from "@backend/lib/db";
import { jsonError, parseBody, withErrorHandling } from "@/lib/api";
import { ProductModel, WishlistModel } from "@backend/models";

export const dynamic = "force-dynamic";

const mergeSchema = z.object({ slugs: z.array(z.string().min(1)).max(50) });

/** Folds a guest's localStorage wishlist into the account on first login. */
export const POST = withErrorHandling("wishlist/merge", async (request: Request) => {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return jsonError(401, "unauthenticated", "Sign in first");

  const { data, response } = await parseBody(request, mergeSchema);
  if (response) return response;

  await connectDb();
  const userId = new Types.ObjectId(session.user.id);
  await WishlistModel.updateOne(
    { user: userId },
    { $setOnInsert: { user: userId } },
    { upsert: true },
  );

  if (data.slugs.length > 0) {
    const products = await ProductModel.find({
      slug: { $in: data.slugs },
      status: "active",
      deletedAt: null,
    })
      .select("_id")
      .lean();
    for (const product of products) {
      await WishlistModel.updateOne(
        { user: userId, "items.product": { $ne: product._id } },
        { $push: { items: { product: product._id, addedAt: new Date() } } },
      );
    }
  }

  const wishlist = await WishlistModel.findOne({ user: userId })
    .populate({ path: "items.product", select: "slug" })
    .lean();
  return NextResponse.json({
    slugs: (wishlist?.items ?? [])
      .map((i) => (i.product as unknown as { slug?: string })?.slug)
      .filter(Boolean),
  });
});
