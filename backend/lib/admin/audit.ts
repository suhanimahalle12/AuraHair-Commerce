import { Types } from "mongoose";
import { connectDb } from "@backend/lib/db";
import { logger } from "@/lib/logger";
import { AuditLogModel } from "@backend/models";

/** Best-effort audit trail for admin actions — never fails the action itself. */
export async function audit(params: {
  actorId: string;
  actorEmail?: string | null;
  action: string;
  entityType: string;
  entityId?: string;
  before?: unknown;
  after?: unknown;
}): Promise<void> {
  try {
    await connectDb();
    await AuditLogModel.create({
      actor: new Types.ObjectId(params.actorId),
      actorEmail: params.actorEmail ?? undefined,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId,
      before: params.before,
      after: params.after,
    });
  } catch (err) {
    logger.error({ err, action: params.action }, "audit log write failed");
  }
}
