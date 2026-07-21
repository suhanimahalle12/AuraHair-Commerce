import { Schema, type Types } from "mongoose";
import { getModel } from "@backend/models/registry";

export interface WishlistItem {
  product: Types.ObjectId;
  addedAt: Date;
}

/** One wishlist per user (guest wishlists live client-side until login). */
export interface Wishlist {
  user: Types.ObjectId;
  items: WishlistItem[];
  createdAt: Date;
  updatedAt: Date;
}

const WishlistItemSchema = new Schema<WishlistItem>(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    addedAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const WishlistSchema = new Schema<Wishlist>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    items: { type: [WishlistItemSchema], default: [] },
  },
  { timestamps: true },
);

WishlistSchema.index({ user: 1 }, { unique: true });

export const WishlistModel = getModel<Wishlist>("Wishlist", WishlistSchema);
