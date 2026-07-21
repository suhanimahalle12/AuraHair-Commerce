import { NextResponse } from "next/server";
import { z } from "zod";
import { Types } from "mongoose";
import { connectDb } from "@backend/lib/db";
import { jsonError, parseBody, withErrorHandling } from "@/lib/api";
import { requireAdminApi } from "@/lib/admin/apiGuard";
import { audit } from "@/lib/admin/audit";
import { recomputeProductRating } from "@/lib/admin/moderation";
import { revalidateStorefront } from "@/lib/admin/revalidate";
import { ReviewModel, REVIEW_STATUSES } from "@backend/models";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

const moderateSchema = z.object({ status: z.enum(REVIEW_STATUSES) });

/** Moderate a review (support+): pending → approved/featured/rejected. */
export const PATCH = withErrorHandling("admin/reviews/moderate", async (request: Request, ctx: Ctx) => {
  const { user, response } = await requireAdminApi("admin");
  if (!user) return response;
  const { id } = await ctx.params;
  if (!Types.ObjectId.isValid(id)) return jsonError(404, "not_found", "Not found");

  const { data, response: bad } = await parseBody(request, moderateSchema);
  if (bad) return bad;

  await connectDb();
  const review = await ReviewModel.findById(id);
  if (!review) return jsonError(404, "not_found", "Not found");

  const before = review.status;
  review.status = data.status;
  await review.save();
  await recomputeProductRating(review.product);

  await audit({
    actorId: user.id,
    actorEmail: user.email,
    action: "reviews.moderate",
    entityType: "Review",
    entityId: id,
    before: { status: before },
    after: { status: data.status },
  });
  revalidateStorefront();
  return NextResponse.json({ item: review.toObject() });
});
