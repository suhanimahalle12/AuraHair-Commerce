import { Schema } from "mongoose";
import { getModel } from "@backend/models/registry";

export interface EmailCampaignAnalytics {
  totalTargeted: number;
  delivered: number;
  opened: number;
  clicked: number;
  bounced: number;
  failed: number;
}

export interface EmailCampaign {
  name: string;
  subject: string;
  previewText?: string;
  body: string;
  bannerImage?: string;
  ctaText?: string;
  ctaLink?: string;
  template: string;
  audience: string;
  targetSegment?: string;
  status: "draft" | "scheduled" | "sending" | "sent" | "failed";
  scheduledAt?: Date;
  sentAt?: Date;
  createdBy: string;
  analytics: EmailCampaignAnalytics;
  createdAt: Date;
  updatedAt: Date;
}

const EmailCampaignSchema = new Schema<EmailCampaign>(
  {
    name: { type: String, required: true, trim: true },
    subject: { type: String, required: true, trim: true },
    previewText: { type: String, trim: true, default: "" },
    body: { type: String, required: true, default: "" },
    bannerImage: { type: String, trim: true, default: "" },
    ctaText: { type: String, trim: true, default: "Explore Ritual →" },
    ctaLink: { type: String, trim: true, default: "/shop" },
    template: { type: String, default: "Default Ritual Template" },
    audience: { type: String, default: "All Subscribers" },
    targetSegment: { type: String, trim: true, default: "" },
    status: {
      type: String,
      enum: ["draft", "scheduled", "sending", "sent", "failed"],
      default: "draft",
      index: true,
    },
    scheduledAt: { type: Date },
    sentAt: { type: Date },
    createdBy: { type: String, default: "Admin" },
    analytics: {
      totalTargeted: { type: Number, default: 0 },
      delivered: { type: Number, default: 0 },
      opened: { type: Number, default: 0 },
      clicked: { type: Number, default: 0 },
      bounced: { type: Number, default: 0 },
      failed: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

export const EmailCampaignModel = getModel<EmailCampaign>("EmailCampaign", EmailCampaignSchema);
