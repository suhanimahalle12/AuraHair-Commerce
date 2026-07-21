import { Schema, type Types } from "mongoose";
import { getModel } from "@backend/models/registry";

export const CONTACT_STATUSES = ["new", "read", "responded"] as const;
export type ContactStatus = (typeof CONTACT_STATUSES)[number];

/** Contact-form messages: stored here AND emailed to the configured admin address (CLAUDE.md §3.18). */
export interface ContactSubmission {
  name: string;
  email: string;
  phone?: string;
  subject?: string;
  message: string;
  status: ContactStatus;
  respondedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const ContactSubmissionSchema = new Schema<ContactSubmission>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    phone: { type: String, trim: true },
    subject: { type: String, trim: true },
    message: { type: String, required: true, trim: true },
    status: { type: String, enum: CONTACT_STATUSES, default: "new", index: true },
    respondedBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

ContactSubmissionSchema.index({ createdAt: -1 });

export const ContactSubmissionModel = getModel<ContactSubmission>(
  "ContactSubmission",
  ContactSubmissionSchema,
);
