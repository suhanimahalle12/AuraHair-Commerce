import { mkdir, readdir, stat, unlink, writeFile } from "node:fs/promises";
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

export function s3Configured(): boolean {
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

export interface MediaAsset {
  /** Storage key, e.g. "uploads/2026-07-22/abc123.png" — pass back verbatim to deleteImage. */
  key: string;
  url: string;
  sizeBytes: number;
  uploadedAt: string;
}

const UPLOADS_ROOT = "uploads";

function isSafeUploadsKey(key: string): boolean {
  return key.startsWith(`${UPLOADS_ROOT}/`) && !key.includes("..") && !path.isAbsolute(key);
}

/** Every uploaded file (Media Library) — S3 bucket listing, or the local dev-fallback directory. */
export async function listImages(): Promise<MediaAsset[]> {
  if (s3Configured()) {
    const { S3Client, ListObjectsV2Command } = await import("@aws-sdk/client-s3");
    const client = new S3Client({
      endpoint: process.env.S3_ENDPOINT,
      region: process.env.S3_REGION || "auto",
      credentials: {
        accessKeyId: process.env.S3_ACCESS_KEY_ID as string,
        secretAccessKey: process.env.S3_SECRET_ACCESS_KEY as string,
      },
      forcePathStyle: true,
    });
    const base = process.env.S3_PUBLIC_URL || `${process.env.S3_ENDPOINT}/${process.env.S3_BUCKET}`;
    const assets: MediaAsset[] = [];
    let token: string | undefined;
    do {
      const page = await client.send(
        new ListObjectsV2Command({ Bucket: process.env.S3_BUCKET, Prefix: `${UPLOADS_ROOT}/`, ContinuationToken: token }),
      );
      for (const obj of page.Contents ?? []) {
        if (!obj.Key) continue;
        assets.push({
          key: obj.Key,
          url: `${base.replace(/\/$/, "")}/${obj.Key}`,
          sizeBytes: obj.Size ?? 0,
          uploadedAt: (obj.LastModified ?? new Date()).toISOString(),
        });
      }
      token = page.IsTruncated ? page.NextContinuationToken : undefined;
    } while (token);
    return assets.sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
  }

  // Dev fallback: walk public/uploads/**.
  const root = path.join(process.cwd(), "public", UPLOADS_ROOT);
  const assets: MediaAsset[] = [];
  async function walk(dir: string): Promise<void> {
    let entries;
    try {
      entries = await readdir(dir, { withFileTypes: true });
    } catch {
      return; // uploads dir doesn't exist yet — nothing uploaded locally.
    }
    for (const entry of entries) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        await walk(full);
      } else {
        const key = path.relative(path.join(process.cwd(), "public"), full).split(path.sep).join("/");
        const s = await stat(full);
        assets.push({ key, url: `/${key}`, sizeBytes: s.size, uploadedAt: s.mtime.toISOString() });
      }
    }
  }
  await walk(root);
  return assets.sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
}

export class MediaDeleteError extends Error {
  constructor(
    public code: "invalid_key" | "not_found",
    message: string,
  ) {
    super(message);
  }
}

/** Deletes one uploaded file by its storage key (Media Library). */
export async function deleteImage(key: string): Promise<void> {
  if (!isSafeUploadsKey(key)) throw new MediaDeleteError("invalid_key", "Refusing to delete outside the uploads directory");

  if (s3Configured()) {
    const { S3Client, DeleteObjectCommand } = await import("@aws-sdk/client-s3");
    const client = new S3Client({
      endpoint: process.env.S3_ENDPOINT,
      region: process.env.S3_REGION || "auto",
      credentials: {
        accessKeyId: process.env.S3_ACCESS_KEY_ID as string,
        secretAccessKey: process.env.S3_SECRET_ACCESS_KEY as string,
      },
      forcePathStyle: true,
    });
    await client.send(new DeleteObjectCommand({ Bucket: process.env.S3_BUCKET, Key: key }));
    return;
  }

  const target = path.join(process.cwd(), "public", key);
  try {
    await unlink(target);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") throw new MediaDeleteError("not_found", "File not found");
    throw err;
  }
}
