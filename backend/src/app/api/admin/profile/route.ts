import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDb } from "@backend/lib/db";
import { jsonError, parseBody, withErrorHandling } from "@/lib/api";
import { requireAdminApi } from "@/lib/admin/apiGuard";
import { audit } from "@/lib/admin/audit";
import { hashPassword, verifyPassword } from "@/lib/auth/passwords";
import { passwordSchema } from "@/lib/validation/auth";
import { UserModel } from "@backend/models";

export const dynamic = "force-dynamic";

const patchSchema = z
  .object({
    name: z.string().trim().min(1).max(120).optional(),
    email: z.string().trim().toLowerCase().email().optional(),
    phone: z.string().trim().max(30).optional(),
    image: z.string().optional(),
    currentPassword: z.string().min(1).optional(),
    newPassword: passwordSchema.optional(),
  })
  .refine((d) => !d.newPassword || d.currentPassword, {
    message: "Enter your current password to set a new one",
    path: ["currentPassword"],
  });

/** Self-service account settings — the logged-in admin's own record only. */
export const GET = withErrorHandling("admin/profile/get", async () => {
  const { user, response } = await requireAdminApi("admin");
  if (!user) return response;

  await connectDb();
  const me = await UserModel.findById(user.id).select("name email phone role image active twoFactorEnabled createdAt updatedAt").lean();
  if (!me) return jsonError(404, "not_found", "Not found");
  return NextResponse.json({
    item: {
      id: user.id,
      name: me.name,
      email: me.email,
      phone: me.phone ?? "",
      role: me.role,
      image: me.image ?? "",
      active: me.active !== false,
      twoFactorEnabled: Boolean(me.twoFactorEnabled),
      createdAt: me.createdAt,
      updatedAt: me.updatedAt,
    },
  });
});

export const PATCH = withErrorHandling("admin/profile/update", async (request: Request) => {
  const { user, response } = await requireAdminApi("admin");
  if (!user) return response;

  const { data, response: bad } = await parseBody(request, patchSchema);
  if (bad) return bad;

  await connectDb();
  const me = await UserModel.findById(user.id).select("+passwordHash");
  if (!me) return jsonError(404, "not_found", "Not found");

  if (data.email && data.email !== me.email) {
    const existing = await UserModel.findOne({ email: data.email, _id: { $ne: me._id } });
    if (existing) {
      return jsonError(409, "email_taken", "This email address is already in use by another user");
    }
    me.email = data.email;
  }

  if (data.newPassword) {
    const ok = me.passwordHash ? await verifyPassword(data.currentPassword!, me.passwordHash) : false;
    if (!ok) return jsonError(403, "wrong_password", "Current password is incorrect");
    me.set({ passwordHash: await hashPassword(data.newPassword) });
  }
  if (data.name !== undefined) me.name = data.name;
  if (data.phone !== undefined) me.phone = data.phone;
  if (data.image !== undefined) me.image = data.image;
  await me.save();

  await audit({
    actorId: user.id,
    actorEmail: user.email,
    action: "profile.update",
    entityType: "User",
    entityId: user.id,
    after: {
      nameChanged: data.name !== undefined,
      imageChanged: data.image !== undefined,
      passwordChanged: Boolean(data.newPassword),
    },
  });

  return NextResponse.json({
    item: {
      id: user.id,
      name: me.name,
      email: me.email,
      phone: me.phone ?? "",
      role: me.role,
      image: me.image ?? "",
      active: me.active !== false,
      twoFactorEnabled: Boolean(me.twoFactorEnabled),
      createdAt: me.createdAt,
      updatedAt: me.updatedAt,
    },
  });
});
