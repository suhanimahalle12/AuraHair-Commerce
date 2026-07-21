import { Schema, type Types } from "mongoose";
import { getModel } from "@backend/models/registry";

/** Owner-managed 301/302 redirect map, honored by middleware (CLAUDE.md §7). */
export interface Redirect {
  fromPath: string;
  toPath: string;
  statusCode: 301 | 302;
  active: boolean;
  note?: string;
  createdBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const RedirectSchema = new Schema<Redirect>(
  {
    fromPath: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      match: [/^\//, "fromPath must start with /"],
      index: true,
    },
    toPath: {
      type: String,
      required: true,
      trim: true,
      match: [/^(\/|https?:\/\/)/, "toPath must be a path starting with / or an absolute URL"],
    },
    statusCode: { type: Number, enum: [301, 302], default: 301 },
    active: { type: Boolean, default: true, index: true },
    note: { type: String, trim: true },
    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

export const RedirectModel = getModel<Redirect>("Redirect", RedirectSchema);
