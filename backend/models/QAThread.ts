import { Schema, type Types } from "mongoose";
import { getModel } from "@backend/models/registry";

export const QA_STATUSES = ["pending", "published", "rejected"] as const;
export type QAStatus = (typeof QA_STATUSES)[number];

export interface QAAnswer {
  user?: Types.ObjectId;
  authorName: string;
  isStaff: boolean;
  body: string;
  createdAt: Date;
}

export interface QAThread {
  product: Types.ObjectId;
  question: {
    user?: Types.ObjectId;
    authorName: string;
    body: string;
    createdAt: Date;
  };
  answers: QAAnswer[];
  status: QAStatus;
  createdAt: Date;
  updatedAt: Date;
}

const QAAnswerSchema = new Schema<QAAnswer>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User" },
    authorName: { type: String, required: true, trim: true },
    isStaff: { type: Boolean, default: false },
    body: { type: String, required: true, trim: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true },
);

/** Product Q&A (PDP section, moderated in Admin → Reviews). */
const QAThreadSchema = new Schema<QAThread>(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true, index: true },
    question: {
      user: { type: Schema.Types.ObjectId, ref: "User" },
      authorName: { type: String, required: true, trim: true },
      body: { type: String, required: true, trim: true },
      createdAt: { type: Date, default: Date.now },
    },
    answers: { type: [QAAnswerSchema], default: [] },
    status: { type: String, enum: QA_STATUSES, default: "pending", index: true },
  },
  { timestamps: true },
);

QAThreadSchema.index({ product: 1, status: 1, createdAt: -1 });

export const QAThreadModel = getModel<QAThread>("QAThread", QAThreadSchema);
