import { NextResponse } from "next/server";
import { Types } from "mongoose";
import { connectDb } from "@backend/lib/db";
import { jsonError, withErrorHandling } from "@/lib/api";
import { requireAdminApi } from "@/lib/admin/apiGuard";
import { getAdminResource } from "@/lib/admin/resources";
import { audit } from "@/lib/admin/audit";
import { revalidateStorefront } from "@/lib/admin/revalidate";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ resource: string; id: string }> };

async function resolve(ctx: Ctx) {
  const { resource: name, id } = await ctx.params;
  const config = getAdminResource(name);
  if (!config || !Types.ObjectId.isValid(id)) return { config: null, id, name };
  return { config, id, name };
}

export const GET = withErrorHandling("admin/resources/get", async (_request: Request, ctx: Ctx) => {
  const { user, response } = await requireAdminApi("admin");
  if (!user) return response;

  const { config, id, name } = await resolve(ctx);
  if (!config) return jsonError(404, "unknown_resource", `No such resource: ${name}`);

  await connectDb();
  const item = await config.model.findById(id).lean();
  if (!item) return jsonError(404, "not_found", "Not found");
  return NextResponse.json({ item });
});

export const PATCH = withErrorHandling("admin/resources/update", async (request: Request, ctx: Ctx) => {
  const { user, response } = await requireAdminApi("admin");
  if (!user) return response;

  const { config, id, name } = await resolve(ctx);
  if (!config) return jsonError(404, "unknown_resource", `No such resource: ${name}`);

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return jsonError(400, "invalid_json", "Request body must be JSON");
  }
  const parsed = config.updateSchema.safeParse(raw);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const path = issue.path.join(".") || "_";
      if (!fields[path]) fields[path] = issue.message;
    }
    return jsonError(400, "validation_error", "Please correct the highlighted fields", fields);
  }

  await connectDb();
  const doc = await config.model.findById(id);
  if (!doc) return jsonError(404, "not_found", "Not found");

  const before = doc.toObject();
  const data = parsed.data as Record<string, unknown>;
  for (const field of config.refArrayFields ?? []) {
    if (Array.isArray(data[field])) {
      data[field] = (data[field] as string[]).map((v) => new Types.ObjectId(v));
    }
  }
  doc.set(data);

  try {
    await doc.save();
  } catch (err) {
    if ((err as { code?: number }).code === 11000) {
      return jsonError(409, "duplicate", "Something with that unique value already exists");
    }
    throw err;
  }

  await audit({
    actorId: user.id,
    actorEmail: user.email,
    action: `${name}.update`,
    entityType: config.entityType,
    entityId: id,
    before,
    after: parsed.data,
  });
  revalidateStorefront();
  return NextResponse.json({ item: doc.toObject() });
});

export const DELETE = withErrorHandling("admin/resources/delete", async (_request: Request, ctx: Ctx) => {
  const { user, response } = await requireAdminApi("admin");
  if (!user) return response;

  const { config, id, name } = await resolve(ctx);
  if (!config) return jsonError(404, "unknown_resource", `No such resource: ${name}`);

  await connectDb();
  const doc = await config.model.findById(id);
  if (!doc) return jsonError(404, "not_found", "Not found");

  if (config.softDelete) {
    doc.set({ deletedAt: new Date() });
    await doc.save();
  } else {
    await doc.deleteOne();
  }

  await audit({
    actorId: user.id,
    actorEmail: user.email,
    action: `${name}.${config.softDelete ? "archive" : "delete"}`,
    entityType: config.entityType,
    entityId: id,
  });
  revalidateStorefront();
  return NextResponse.json({ ok: true });
});
