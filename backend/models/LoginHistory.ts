import { Schema, Types } from "mongoose";
import { getModel } from "@backend/models/registry";

export interface LoginHistory {
  userId: Types.ObjectId;
  email: string;
  browser: string;
  device: string;
  ipAddress: string;
  status: "Success" | "Failed";
  createdAt: Date;
}

const LoginHistorySchema = new Schema<LoginHistory>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    email: { type: String, required: true },
    browser: { type: String, required: true },
    device: { type: String, required: true },
    ipAddress: { type: String, required: true },
    status: { type: String, enum: ["Success", "Failed"], required: true },
  },
  { timestamps: true },
);

export const LoginHistoryModel = getModel<LoginHistory>("LoginHistory", LoginHistorySchema);
