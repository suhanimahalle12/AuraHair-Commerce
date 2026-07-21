import { mkdir, writeFile } from "node:fs/promises";
import crypto from "node:crypto";
import path from "node:path";
import { logger } from "@/lib/logger";

/**
 * Image storage (CLAUDE.md §6): S3-compatible object storage when configured
 * (S3_ENDPOINT/S3_BUCKET/S3_ACCESS_KEY_ID/S3_SECRET_ACCESS_KEY[/S3_PUBLIC_URL]),
 * local-disk fallback under public/uploads for development only.
 */

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
  "image/svg+xml": "svg",
};

export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

export class UploadError extends Error {
  constructor(
    public code: "unsupported_type" | "too_large",
    message: string,
  ) {
    super(message);
  }
}

function s3Configured(): boolean {
  return Boolean(
    process.env.S3_ENDPOINT &&
      process.env.S3_BUCKET &&
      process.env.S3_ACCESS_KEY_ID &&
      process.env.S3_SECRET_ACCESS_KEY,
  );
}

export async function storeImage(file: {
  buffer: Buffer;
  contentType: string;
}): Promise<{ url: string; transport: "s3" | "local" }> {
  const ext = ALLOWED_TYPES[file.contentType];
  if (!ext) throw new UploadError("unsupported_type", "Use JPEG, PNG, WebP, AVIF or SVG images");
  if (file.buffer.byteLength > MAX_UPLOAD_BYTES) {
    throw new UploadError("too_large", "Images must be 8 MB or smaller");
  }

  const key = `uploads/${new Date().toISOString().slice(0, 10)}/${crypto.randomBytes(8).toString("hex")}.${ext}`;

  if (s3Configured()) {
    const { S3Client, PutObjectCommand } = await import("@aws-sdk/client-s3");
    const client = new S3Client({
      endpoint: process.env.S3_ENDPOINT,
      region: process.env.S3_REGION || "auto",
      credentials: {
        accessKeyId: process.env.S3_ACCESS_KEY_ID as string,
        secretAccessKey: process.env.S3_SECRET_ACCESS_KEY as string,
      },
      forcePathStyle: true,
    });
    await client.send(
      new PutObjectCommand({
        Bucket: process.env.S3_BUCKET,
        Key: key,
        Body: file.buffer,
        ContentType: file.contentType,
      }),
    );
    const base = process.env.S3_PUBLIC_URL || `${process.env.S3_ENDPOINT}/${process.env.S3_BUCKET}`;
    return { url: `${base.replace(/\/$/, "")}/${key}`, transport: "s3" };
  }

  // Dev fallback: public/uploads (gitignored).
  const target = path.join(process.cwd(), "public", key);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, file.buffer);
  logger.info({ key }, "image stored on local disk (dev fallback)");
  return { url: `/${key}`, transport: "local" };
}
