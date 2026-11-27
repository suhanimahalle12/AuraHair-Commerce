import { Schema, type Types } from "mongoose";
import { getModel } from "@backend/models/registry";

export interface PushSubscriptionKeys {
  p256dh: string;
  auth: string;
}

export interface PushSubscriptionPreferences {
  promotional: boolean;
  orderUpdates: boolean;
  productLaunches: boolean;
  offers: boolean;
}

export interface PushSubscription {
  endpoint: string;
  keys: PushSubscriptionKeys;
  user?: Types.ObjectId;
  email?: string;
  userAgent?: string;
  preferences: PushSubscriptionPreferences;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const PushSubscriptionSchema = new Schema<PushSubscription>(
  {
    endpoint: { type: String, required: true, unique: true, trim: true, index: true },
    keys: {
      p256dh: { type: String, required: true, trim: true },
      auth: { type: String, required: true, trim: true },
    },
    user: { type: Schema.Types.ObjectId, ref: "User", index: true },
    email: { type: String, lowercase: true, trim: true },
    userAgent: { type: String, default: "" },
    preferences: {
      promotional: { type: Boolean, default: true },
      orderUpdates: { type: Boolean, default: true },
      productLaunches: { type: Boolean, default: true },
      offers: { type: Boolean, default: true },
    },
    active: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

export const PushSubscriptionModel = getModel<PushSubscription>("PushSubscription", PushSubscriptionSchema);
