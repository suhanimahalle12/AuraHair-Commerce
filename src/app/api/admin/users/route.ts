import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDb } from "@/lib/db";
import { jsonError, parseBody, withErrorHandling } from "@/lib/api";
import { requireAdminApi } from "@/lib/admin/apiGuard";
import { audit } from "@/lib/admin/audit";
import { hashPassword } from "@/lib/auth/passwords";
import { passwordSchema, emailSchema } from "@/lib/validation/auth";
import { UserModel } from "@/models";

export const dynamic = "force-dynamic";

export const GET = withErrorHandling("admin/users/list", async () => {
  const { user, response } = await requireAdminApi("owner");
  if (!user) return response;
  await connectDb();
  const items = await UserModel.find({ role: { $in: ["support", "manager", "owner"] } })
    .sort({ role: -1, name: 1 })
    .select("name email role active createdAt")
    .lean();
  return NextResponse.json({ items });
});

const createSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: emailSchema,
  password: passwordSchema,
  role: z.enum(["support", "manager", "owner"]),
});

/** Create an admin user — OWNER only (CLAUDE.md §4 Settings). */
export const POST = withErrorHandling("admin/users/create", async (request: Request) => {
  const { user, response } = await requireAdminApi("owner");
  if (!user) return response;

  const { data, response: bad } = await parseBody(request, createSchema);
  if (bad) return bad;

  await connectDb();
  if (await UserModel.findOne({ email: data.email }).lean()) {
    return jsonError(409, "email_taken", "A user with this email already exists");
  }

  const created = await UserModel.create({
    name: data.name,
    email: data.email,
    passwordHash: await hashPassword(data.password),
    role: data.role,
    emailVerifiedAt: new Date(),
  });

  await audit({
    actorId: user.id,
    actorEmail: user.email,
    action: "admin-users.create",
    entityType: "User",
    entityId: String(created._id),
    after: { email: data.email, role: data.role },
  });
  return NextResponse.json(
    { item: { id: String(created._id), name: created.name, email: created.email, role: created.role } },
    { status: 201 },
  );
});
