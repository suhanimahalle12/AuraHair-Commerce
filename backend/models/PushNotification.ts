import { Schema } from "mongoose";
import { getModel } from "@backend/models/registry";

export interface PushNotificationAnalytics {
  totalSent: number;
  delivered: number;
  failed: number;
  opened: number;
  clicked: number;
}

export interface PushNotification {
  title: string;
  message: string;
  bannerImage?: string;
  ctaText?: string;
  landingUrl?: string;
  targetAudience: string;
  targetSegment?: string;
  status: "draft" | "scheduled" | "sending" | "sent" | "failed";
  scheduledAt?: Date;
  sentAt?: Date;
  analytics: PushNotificationAnalytics;
  createdAt: Date;
  updatedAt: Date;
}

const PushNotificationSchema = new Schema<PushNotification>(
  {
    title: { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true },
    bannerImage: { type: String, trim: true, default: "" },
    ctaText: { type: String, trim: true, default: "View Offer" },
    landingUrl: { type: String, trim: true, default: "/shop" },
    targetAudience: { type: String, default: "All App Users" },
    targetSegment: { type: String, trim: true, default: "" },
    status: {
      type: String,
      enum: ["draft", "scheduled", "sending", "sent", "failed"],
      default: "draft",
      index: true,
    },
    scheduledAt: { type: Date },
    sentAt: { type: Date },
    analytics: {
      totalSent: { type: Number, default: 0 },
      delivered: { type: Number, default: 0 },
      failed: { type: Number, default: 0 },
      opened: { type: Number, default: 0 },
      clicked: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

export const PushNotificationModel = getModel<PushNotification>("PushNotification", PushNotificationSchema);
