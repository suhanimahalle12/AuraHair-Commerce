import { NextResponse } from "next/server";
import { withErrorHandling, jsonError } from "@/lib/api";
import { requireAdminApi } from "@/lib/admin/apiGuard";
import { audit } from "@/lib/admin/audit";
import { deleteImage, listImages, MediaDeleteError } from "@/lib/storage";

export const dynamic = "force-dynamic";

/** System → Media Library: every uploaded image (S3 bucket, or the local dev-fallback directory). */
export const GET = withErrorHandling("admin/media/list", async () => {
  const { user, response } = await requireAdminApi("admin");
  if (!user) return response;

  const assets = await listImages();
  return NextResponse.json({ items: assets });
});

export const DELETE = withErrorHandling("admin/media/delete", async (request: Request) => {
  const { user, response } = await requireAdminApi("admin");
  if (!user) return response;

  const url = new URL(request.url);
  const key = url.searchParams.get("key");
  if (!key) return jsonError(400, "missing_key", "A `key` query param is required");

  try {
    await deleteImage(key);
  } catch (err) {
    if (err instanceof MediaDeleteError) {
      return jsonError(err.code === "not_found" ? 404 : 400, err.code, err.message);
    }
    throw err;
  }

  await audit({
    actorId: user.id,
    actorEmail: user.email,
    action: "media.delete",
    entityType: "MediaAsset",
    entityId: key,
  });
  return NextResponse.json({ deleted: true });
});
