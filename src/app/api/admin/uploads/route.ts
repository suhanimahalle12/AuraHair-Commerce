import { NextResponse } from "next/server";
import { jsonError, withErrorHandling } from "@/lib/api";
import { requireAdminApi } from "@/lib/admin/apiGuard";
import { storeImage, UploadError } from "@/lib/storage";

export const dynamic = "force-dynamic";

/** Admin image upload (multipart) → S3 when configured, local disk in dev. */
export const POST = withErrorHandling("admin/uploads", async (request: Request) => {
  const { user, response } = await requireAdminApi("manager");
  if (!user) return response;

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return jsonError(400, "invalid_form", "Send multipart/form-data with a `file` field");
  }
  const file = form.get("file");
  if (!(file instanceof File)) {
    return jsonError(400, "invalid_form", "Send multipart/form-data with a `file` field");
  }

  try {
    const stored = await storeImage({
      buffer: Buffer.from(await file.arrayBuffer()),
      contentType: file.type,
    });
    return NextResponse.json(stored, { status: 201 });
  } catch (err) {
    if (err instanceof UploadError) return jsonError(400, err.code, err.message);
    throw err;
  }
});
