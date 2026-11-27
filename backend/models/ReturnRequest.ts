import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface ReturnItemSubdocument {
  name: string;
  sku: string;
  qty: number;
  pricePaise: number;
  image?: string;
}

export interface ReturnTimelineItem {
  title: string;
  date: string;
  note?: string;
}

export interface ReturnRequestDoc extends Document {
  rmaId: string;
  orderNumber: string;
  userId?: mongoose.Types.ObjectId;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  items: ReturnItemSubdocument[];
  reason: string;
  customerNotes?: string;
  uploadedImages: string[];
  status: "pending" | "approved" | "rejected" | "received" | "completed";
  assignedStaff?: string;
  internalNotes?: string;
  timeline: ReturnTimelineItem[];
  refundAmountPaise: number;
  createdAt: Date;
  updatedAt: Date;
}

const itemSchema = new Schema<ReturnItemSubdocument>(
  {
    name: { type: String, required: true },
    sku: { type: String, required: true },
    qty: { type: Number, required: true, min: 1 },
    pricePaise: { type: Number, required: true },
    image: { type: String, default: "" },
  },
  { _id: false },
);

const timelineSchema = new Schema<ReturnTimelineItem>(
  {
    title: { type: String, required: true },
    date: { type: String, required: true },
    note: { type: String },
  },
  { _id: false },
);

const returnRequestSchema = new Schema<ReturnRequestDoc>(
  {
    rmaId: { type: String, required: true, unique: true, index: true },
    orderNumber: { type: String, required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", index: true },
    customerName: { type: String, required: true },
    customerEmail: { type: String, required: true, index: true },
    customerPhone: { type: String, default: "" },
    items: { type: [itemSchema], default: [] },
    reason: { type: String, required: true },
    customerNotes: { type: String, default: "" },
    uploadedImages: { type: [String], default: [] },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected", "received", "completed"],
      default: "pending",
      index: true,
    },
    assignedStaff: { type: String, default: "Support Team" },
    internalNotes: { type: String, default: "" },
    timeline: { type: [timelineSchema], default: [] },
    refundAmountPaise: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export const ReturnRequestModel: Model<ReturnRequestDoc> =
  mongoose.models.ReturnRequest || mongoose.model<ReturnRequestDoc>("ReturnRequest", returnRequestSchema);
