import { NextResponse } from "next/server";
import { z } from "zod";
import { Types } from "mongoose";
import { connectDb } from "@backend/lib/db";
import { jsonError, parseBody, withErrorHandling } from "@/lib/api";
import { requireAdminApi } from "@/lib/admin/apiGuard";
import { audit } from "@/lib/admin/audit";
import { revalidateStorefront } from "@/lib/admin/revalidate";
import { QAThreadModel } from "@backend/models";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

const actionSchema = z.object({
  action: z.enum(["answer", "reject"]),
  answer: z.string().trim().min(2).max(3000).optional(),
});

/** Answer publishes the thread with a staff reply; reject hides it. Support+. */
export const PATCH = withErrorHandling("admin/qa/moderate", async (request: Request, ctx: Ctx) => {
  const { user, response } = await requireAdminApi("admin");
  if (!user) return response;
  const { id } = await ctx.params;
  if (!Types.ObjectId.isValid(id)) return jsonError(404, "not_found", "Not found");

  const { data, response: bad } = await parseBody(request, actionSchema);
  if (bad) return bad;
  if (data.action === "answer" && !data.answer) {
    return jsonError(400, "validation_error", "An answer is required", { answer: "Write the answer" });
  }

  await connectDb();
  const thread = await QAThreadModel.findById(id);
  if (!thread) return jsonError(404, "not_found", "Not found");

  if (data.action === "answer") {
    thread.answers.push({
      authorName: "The atelier",
      user: new Types.ObjectId(user.id),
      isStaff: true,
      body: data.answer as string,
      createdAt: new Date(),
    });
    thread.status = "published";
  } else {
    thread.status = "rejected";
  }
  await thread.save();

  await audit({
    actorId: user.id,
    actorEmail: user.email,
    action: `qa.${data.action}`,
    entityType: "QAThread",
    entityId: id,
  });
  revalidateStorefront();
  return NextResponse.json({ item: thread.toObject() });
});
