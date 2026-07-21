import { NextResponse } from "next/server";
import { Types } from "mongoose";
import { connectDb } from "@backend/lib/db";
import { jsonError, withErrorHandling } from "@/lib/api";
import { requireAdminApi } from "@/lib/admin/apiGuard";
import { getAdminResource } from "@/lib/admin/resources";
import { audit } from "@/lib/admin/audit";
import { revalidateStorefront } from "@/lib/admin/revalidate";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ resource: string }> };

function castRefArrays(data: Record<string, unknown>, fields: string[] = []): Record<string, unknown> {
  const out = { ...data };
  for (const field of fields) {
    const value = out[field];
    if (Array.isArray(value)) {
      out[field] = value.map((id) => new Types.ObjectId(String(id)));
    }
  }
  return out;
}

/** GET list (?q= search, ?page=, ?limit=) — any admin role. */
export const GET = withErrorHandling("admin/resources/list", async (request: Request, ctx: Ctx) => {
  const { user, response } = await requireAdminApi("admin");
  if (!user) return response;

  const { resource: name } = await ctx.params;
  const config = getAdminResource(name);
  if (!config) return jsonError(404, "unknown_resource", `No such resource: ${name}`);

  const url = new URL(request.url);
  const q = url.searchParams.get("q")?.trim();
  const page = Math.max(1, Number(url.searchParams.get("page")) || 1);
  const limit = Math.min(100, Math.max(1, Number(url.searchParams.get("limit")) || 50));

  await connectDb();
  const filter: Record<string, unknown> = {};
  if (config.softDelete) filter.deletedAt = null;
  if (q && config.searchFields.length > 0) {
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = config.searchFields.map((f) => ({ [f]: rx }));
  }

  const [items, total] = await Promise.all([
    config.model
      .find(filter)
      .sort(config.listSort)
      .skip((page - 1) * limit)
      .limit(limit)
      .select(config.listSelect)
      .lean(),
    config.model.countDocuments(filter),
  ]);

  return NextResponse.json({ items, total, page, pageCount: Math.max(1, Math.ceil(total / limit)) });
});

/** POST create — manager+. */
export const POST = withErrorHandling("admin/resources/create", async (request: Request, ctx: Ctx) => {
  const { user, response } = await requireAdminApi("admin");
  if (!user) return response;

  const { resource: name } = await ctx.params;
  const config = getAdminResource(name);
  if (!config) return jsonError(404, "unknown_resource", `No such resource: ${name}`);

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return jsonError(400, "invalid_json", "Request body must be JSON");
  }
  const parsed = config.createSchema.safeParse(raw);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const path = issue.path.join(".") || "_";
      if (!fields[path]) fields[path] = issue.message;
    }
    return jsonError(400, "validation_error", "Please correct the highlighted fields", fields);
  }

  await connectDb();
  const data = castRefArrays(parsed.data as Record<string, unknown>, config.refArrayFields);

  try {
    const doc = await config.model.create(data);
    await audit({
      actorId: user.id,
      actorEmail: user.email,
      action: `${name}.create`,
      entityType: config.entityType,
      entityId: String(doc._id),
      after: parsed.data,
    });
    revalidateStorefront();
    return NextResponse.json({ item: doc.toObject() }, { status: 201 });
  } catch (err) {
    if ((err as { code?: number }).code === 11000) {
      return jsonError(409, "duplicate", "Something with that unique value already exists");
    }
    throw err;
  }
});
