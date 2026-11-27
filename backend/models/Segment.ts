import { Schema } from "mongoose";
import { getModel } from "@backend/models/registry";

export type SegmentType = "automated" | "manual";
export type SegmentStatus = "active" | "inactive";

export interface SegmentRules {
  minOrders?: number;
  maxOrders?: number;
  minSpendRupees?: number;
  maxSpendRupees?: number;
  hairConcerns?: string[];
  hasNewsletter?: boolean;
  hasGiftCard?: boolean;
  hasAbandonedCart?: boolean;
  purchasedProductIds?: string[];
}

export interface Segment {
  name: string;
  slug: string;
  description: string;
  type: SegmentType;
  status: SegmentStatus;
  color?: string;
  rules: SegmentRules;
  customerCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const SegmentSchema = new Schema<Segment>(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    description: { type: String, default: "", trim: true },
    type: { type: String, enum: ["automated", "manual"], default: "manual", index: true },
    status: { type: String, enum: ["active", "inactive"], default: "active", index: true },
    color: { type: String, default: "#2E4034" },
    rules: {
      minOrders: { type: Number },
      maxOrders: { type: Number },
      minSpendRupees: { type: Number },
      maxSpendRupees: { type: Number },
      hairConcerns: { type: [String], default: [] },
      hasNewsletter: { type: Boolean },
      hasGiftCard: { type: Boolean },
      hasAbandonedCart: { type: Boolean },
      purchasedProductIds: { type: [String], default: [] },
    },
    customerCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const SegmentModel = getModel<Segment>("Segment", SegmentSchema);
