import { NextResponse } from "next/server";
import { connectDb } from "@backend/lib/db";
import { jsonError, parseBody, withErrorHandling } from "@/lib/api";
import { requireAdminApi } from "@/lib/admin/apiGuard";
import { ReturnRequestModel } from "@backend/models";
import { z } from "zod";

export const dynamic = "force-dynamic";

const updateReturnSchema = z.object({
  status: z.enum(["pending", "approved", "rejected", "received", "completed"]).optional(),
  assignedStaff: z.string().optional(),
  internalNotes: z.string().optional(),
  note: z.string().optional(),
});

export const PATCH = withErrorHandling("admin/returns/update", async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
  const { response } = await requireAdminApi("admin");
  if (response) return response;

  const { id } = await params;
  const { data, response: bad } = await parseBody(request, updateReturnSchema);
  if (bad) return bad;

  await connectDb();
  const returnReq = await ReturnRequestModel.findById(id);
  if (!returnReq) {
    return jsonError(404, "not_found", "Return request not found");
  }

  if (data.status && data.status !== returnReq.status) {
    returnReq.status = data.status;
    const dateStr = new Date().toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" });
    returnReq.timeline.push({
      title: `Status updated to ${data.status.toUpperCase()}`,
      date: dateStr,
      note: data.note || `Admin updated status to ${data.status}`,
    });
  }

  if (data.assignedStaff !== undefined) returnReq.assignedStaff = data.assignedStaff;
  if (data.internalNotes !== undefined) returnReq.internalNotes = data.internalNotes;

  await returnReq.save();
  return NextResponse.json({ item: returnReq });
});
