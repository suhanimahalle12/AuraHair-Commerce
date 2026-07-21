import { Schema, type Types } from "mongoose";
import { intValidator } from "@backend/models/common";
import { getModel } from "@backend/models/registry";

export const REVIEW_STATUSES = ["pending", "approved", "featured", "rejected"] as const;
export type ReviewStatus = (typeof REVIEW_STATUSES)[number];

export interface Review {
  product: Types.ObjectId;
  user?: Types.ObjectId;
  /** Snapshot for display — survives account changes/deletion. */
  authorName: string;
  order?: Types.ObjectId; // basis of the verified-purchase badge
  rating: number;
  title?: string;
  body: string;
  photos: string[];
  verifiedPurchase: boolean;
  status: ReviewStatus;
  adminReply?: { body?: string; at?: Date; by?: Types.ObjectId };
  createdAt: Date;
  updatedAt: Date;
}

const ReviewSchema = new Schema<Review>(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true, index: true },
    user: { type: Schema.Types.ObjectId, ref: "User" },
    authorName: { type: String, required: true, trim: true },
    order: { type: Schema.Types.ObjectId, ref: "Order" },
    rating: { type: Number, required: true, validate: intValidator, min: 1, max: 5 },
    title: { type: String, trim: true },
    body: { type: String, required: true, trim: true },
    photos: { type: [String], default: [] },
    verifiedPurchase: { type: Boolean, default: false },
    status: { type: String, enum: REVIEW_STATUSES, default: "pending", index: true },
    adminReply: {
      body: { type: String, trim: true },
      at: { type: Date },
      by: { type: Schema.Types.ObjectId, ref: "User" },
    },
  },
  { timestamps: true },
);

// PDP review listing: approved/featured reviews for a product, newest first.
ReviewSchema.index({ product: 1, status: 1, createdAt: -1 });

export const ReviewModel = getModel<Review>("Review", ReviewSchema);
