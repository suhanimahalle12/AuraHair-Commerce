import { Schema, type Types } from "mongoose";
import { getModel } from "@backend/models/registry";

/**
 * Append-only audit trail for admin actions (inventory adjustments, settings
 * changes, SEO edits, role changes…). Written by the service layer; never
 * updated or deleted.
 */
export interface AuditLog {
  actor?: Types.ObjectId;
  actorEmail?: string; // snapshot
  action: string; // e.g. "inventory.adjust"
  entityType: string; // e.g. "Product"
  entityId?: string;
  before?: unknown;
  after?: unknown;
  ip?: string;
  createdAt: Date;
}

const AuditLogSchema = new Schema<AuditLog>(
  {
    actor: { type: Schema.Types.ObjectId, ref: "User", index: true },
    actorEmail: { type: String, lowercase: true, trim: true },
    action: { type: String, required: true, trim: true },
    entityType: { type: String, required: true, trim: true },
    entityId: { type: String, trim: true },
    before: { type: Schema.Types.Mixed },
    after: { type: Schema.Types.Mixed },
    ip: { type: String, trim: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

AuditLogSchema.index({ entityType: 1, entityId: 1, createdAt: -1 });
AuditLogSchema.index({ createdAt: -1 });

export const AuditLogModel = getModel<AuditLog>("AuditLog", AuditLogSchema);
