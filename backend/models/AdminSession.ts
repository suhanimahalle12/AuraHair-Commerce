import { Schema, Types } from "mongoose";
import { getModel } from "@backend/models/registry";

export interface AdminSession {
  userId: Types.ObjectId;
  sessionId: string;
  browser: string;
  device: string;
  ipAddress: string;
  lastActiveAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const AdminSessionSchema = new Schema<AdminSession>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    sessionId: { type: String, required: true, unique: true, index: true },
    browser: { type: String, required: true },
    device: { type: String, required: true },
    ipAddress: { type: String, required: true },
    lastActiveAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

export const AdminSessionModel = getModel<AdminSession>("AdminSession", AdminSessionSchema);
