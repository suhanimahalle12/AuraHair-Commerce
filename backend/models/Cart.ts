import { Schema, type Types } from "mongoose";
import { intValidator } from "@backend/models/common";
import { getModel } from "@backend/models/registry";

export interface CartItem {
  product: Types.ObjectId;
  variantSku: string;
  quantity: number;
  /** Price snapshot at add-time; re-validated against live price at checkout. */
  unitPricePaise: number;
  addedAt: Date;
}

/** One cart per logged-in user (user) or guest browser (sessionId). */
export interface Cart {
  user?: Types.ObjectId;
  sessionId?: string;
  items: CartItem[];
  couponCode?: string;
  /** Set for guest carts only — TTL cleanup below removes abandoned ones. */
  expiresAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const CartItemSchema = new Schema<CartItem>(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    variantSku: { type: String, required: true, trim: true, uppercase: true },
    quantity: { type: Number, required: true, validate: intValidator, min: 1 },
    unitPricePaise: { type: Number, required: true, validate: intValidator, min: 0 },
    addedAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const CartSchema = new Schema<Cart>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User" },
    sessionId: { type: String, trim: true },
    items: { type: [CartItemSchema], default: [] },
    couponCode: { type: String, trim: true, uppercase: true },
    expiresAt: { type: Date },
  },
  { timestamps: true },
);

CartSchema.pre("validate", function (next) {
  if (!this.user && !this.sessionId) {
    next(new Error("A cart must belong to a user or a guest session"));
    return;
  }
  next();
});

CartSchema.index({ user: 1 }, { unique: true, sparse: true });
CartSchema.index({ sessionId: 1 }, { unique: true, sparse: true });
CartSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const CartModel = getModel<Cart>("Cart", CartSchema);
