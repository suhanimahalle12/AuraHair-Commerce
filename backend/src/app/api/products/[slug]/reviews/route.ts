import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "next-auth";
import { Types } from "mongoose";
import { authOptions } from "@/lib/auth/options";
import { connectDb } from "@backend/lib/db";
import { jsonError, parseBody, withErrorHandling } from "@/lib/api";
import { clientIpFrom, rateLimit } from "@backend/lib/rateLimit";
import { OrderModel, ProductModel, ReviewModel } from "@backend/models";

export const dynamic = "force-dynamic";

const SETTLED_STATUSES = ["paid", "processing", "shipped", "delivered"];

const reviewSchema = z.object({
  name: z.string().trim().min(2, "Tell us your name").max(80),
  rating: z.number().int("Pick a star rating").min(1, "Pick a star rating").max(5),
  title: z.string().trim().max(120).optional().or(z.literal("")),
  review: z.string().trim().min(10, "Add a little more detail").max(4000),
});

/**
 * Customer review submission (CLAUDE.md §3.3). Reviews enter as `pending` and
 * appear on the PDP only after moderation in Admin → Reviews & Q&A. When the
 * reviewer is signed in and has a settled order containing this product, the
 * review carries the verified-purchase badge.
 */
export const POST = withErrorHandling(
  "products/reviews",
  async (request: Request, context: { params: Promise<{ slug: string }> }) => {
    const ip = clientIpFrom(new Headers(request.headers));
    const limited = rateLimit(`review:${ip}`, 5, 15 * 60 * 1000);
    if (!limited.ok) {
      return jsonError(429, "rate_limited", "Too many reviews in a row — please try again shortly.");
    }

    const { data, response } = await parseBody(request, reviewSchema);
    if (response) return response;

    const { slug } = await context.params;
    await connectDb();
    const product = await ProductModel.findOne({ slug, status: "active", deletedAt: null })
      .select("_id")
      .lean();
    if (!product) return jsonError(404, "product_not_found", "Product not found");

    const session = await getServerSession(authOptions);
    const userId =
      session?.user?.id && Types.ObjectId.isValid(session.user.id)
        ? new Types.ObjectId(session.user.id)
        : null;

    let verifiedOrderId: Types.ObjectId | null = null;
    if (userId) {
      // One review per customer per product.
      const already = await ReviewModel.exists({ product: product._id, user: userId });
      if (already) {
        return jsonError(409, "already_reviewed", "You have already reviewed this formula.");
      }
      const order = await OrderModel.findOne({
        user: userId,
        status: { $in: SETTLED_STATUSES },
        "items.product": product._id,
      })
        .select("_id")
        .lean();
      verifiedOrderId = order?._id ?? null;
    }

    await ReviewModel.create({
      product: product._id,
      ...(userId ? { user: userId } : {}),
      authorName: data.name,
      ...(verifiedOrderId ? { order: verifiedOrderId } : {}),
      rating: data.rating,
      ...(data.title ? { title: data.title } : {}),
      body: data.review,
      verifiedPurchase: Boolean(verifiedOrderId),
      status: "pending",
    });

    return NextResponse.json(
      { message: "Thank you — your review is with the atelier and will appear once approved." },
      { status: 201 },
    );
  },
);
