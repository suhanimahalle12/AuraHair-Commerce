import { Types } from "mongoose";
import { connectDb } from "@backend/lib/db";
import { ProductModel, ReviewModel } from "@backend/models";

/** Recomputes a product's denormalized rating aggregates from visible reviews. */
export async function recomputeProductRating(productId: Types.ObjectId | string): Promise<void> {
  await connectDb();
  const id = typeof productId === "string" ? new Types.ObjectId(productId) : productId;
  const visible = await ReviewModel.find({ product: id, status: { $in: ["approved", "featured"] } })
    .select("rating")
    .lean();
  const ratingCount = visible.length;
  const ratingAvg =
    ratingCount === 0
      ? 0
      : Math.round((visible.reduce((sum, r) => sum + r.rating, 0) / ratingCount) * 10) / 10;
  await ProductModel.updateOne({ _id: id }, { $set: { ratingAvg, ratingCount } });
}
