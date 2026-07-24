import { Schema, type Types } from "mongoose";
import { getModel } from "@backend/models/registry";

export const SUPPORT_TICKET_STATUSES = ["open", "pending", "resolved", "closed"] as const;
export type SupportTicketStatus = (typeof SUPPORT_TICKET_STATUSES)[number];

export const SUPPORT_TICKET_PRIORITIES = ["low", "normal", "high", "urgent"] as const;
export type SupportTicketPriority = (typeof SUPPORT_TICKET_PRIORITIES)[number];

export interface SupportTicketMessage {
  body: string;
  /** Customer-facing replies are emailed; internal notes never leave the admin panel. */
  visibility: "public" | "internal";
  authorId?: Types.ObjectId;
  authorEmail?: string;
  createdAt: Date;
}

/**
 * Internal support-case tracker (Users & Access → Support). Distinct from
 * ContactSubmission (storefront-inbound messages): tickets are logged by
 * admins for cases raised over phone/chat/email and tracked to resolution.
 */
export interface SupportTicket {
  subject: string;
  customerName: string;
  customerEmail: string;
  priority: SupportTicketPriority;
  status: SupportTicketStatus;
  assignedTo?: Types.ObjectId;
  messages: SupportTicketMessage[];
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const SupportTicketMessageSchema = new Schema<SupportTicketMessage>(
  {
    body: { type: String, required: true, trim: true },
    visibility: { type: String, enum: ["public", "internal"], default: "public" },
    authorId: { type: Schema.Types.ObjectId, ref: "User" },
    authorEmail: { type: String, trim: true },
    createdAt: { type: Date, default: () => new Date() },
  },
  { _id: false },
);

const SupportTicketSchema = new Schema<SupportTicket>(
  {
    subject: { type: String, required: true, trim: true, maxlength: 200 },
    customerName: { type: String, required: true, trim: true },
    customerEmail: { type: String, required: true, lowercase: true, trim: true, index: true },
    priority: { type: String, enum: SUPPORT_TICKET_PRIORITIES, default: "normal", index: true },
    status: { type: String, enum: SUPPORT_TICKET_STATUSES, default: "open", index: true },
    assignedTo: { type: Schema.Types.ObjectId, ref: "User" },
    messages: { type: [SupportTicketMessageSchema], default: [] },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true },
);

SupportTicketSchema.index({ createdAt: -1 });

export const SupportTicketModel = getModel<SupportTicket>("SupportTicket", SupportTicketSchema);
