import { NextResponse } from "next/server";
import { z } from "zod";
import { Types } from "mongoose";
import { connectDb } from "@/lib/db";
import { jsonError, parseBody, withErrorHandling } from "@/lib/api";
import { requireAdminApi } from "@/lib/admin/apiGuard";
import { audit } from "@/lib/admin/audit";
import { hashPassword } from "@/lib/auth/passwords";
import { passwordSchema } from "@/lib/validation/auth";
import { UserModel } from "@/models";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

const updateSchema = z.object({
  role: z.enum(["support", "manager", "owner"]).optional(),
  active: z.boolean().optional(),
  password: passwordSchema.optional(),
});

/** Role/status/password changes for admin users — OWNER only, self-lockout guarded. */
export const PATCH = withErrorHandling("admin/users/update", async (request: Request, ctx: Ctx) => {
  const { user, response } = await requireAdminApi("owner");
  if (!user) return response;
  const { id } = await ctx.params;
  if (!Types.ObjectId.isValid(id)) return jsonError(404, "not_found", "Not found");

  const { data, response: bad } = await parseBody(request, updateSchema);
  if (bad) return bad;

  if (id === user.id && (data.role !== undefined || data.active === false)) {
    return jsonError(409, "self_lockout", "You can't demote or deactivate your own account");
  }

  await connectDb();
  const target = await UserModel.findById(id);
  if (!target || target.role === "customer") return jsonError(404, "not_found", "Not found");

  const before = { role: target.role, active: target.active };
  if (data.role !== undefined) target.role = data.role;
  if (data.active !== undefined) target.active = data.active;
  if (data.password) target.set({ passwordHash: await hashPassword(data.password) });
  await target.save();

  await audit({
    actorId: user.id,
    actorEmail: user.email,
    action: "admin-users.update",
    entityType: "User",
    entityId: id,
    before,
    after: { role: target.role, active: target.active, passwordChanged: Boolean(data.password) },
  });
  return NextResponse.json({
    item: { id, name: target.name, email: target.email, role: target.role, active: target.active },
  });
});
