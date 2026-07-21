import mongoose from "mongoose";
import { env } from "@/lib/env";
import { logger } from "@/lib/logger";

/**
 * Cached Mongoose connection, safe across Next.js dev hot-reloads and
 * serverless invocations. Every data access path goes through connectDb().
 *
 * NOTE: dns.setServers() was removed — it cannot be called from worker threads
 * (Next.js 15 / Node.js 24 runs route handlers in worker_threads), which caused
 * "the worker has exited" / MODULE_NOT_FOUND crashes. Mongoose's own DNS
 * resolution works correctly without overriding the resolver.
 */
declare global {
  var __ojasMongoose:
    | {
        conn: typeof mongoose | null;
        promise: Promise<typeof mongoose> | null;
      }
    | undefined;
}

const cached = globalThis.__ojasMongoose ?? { conn: null, promise: null };
globalThis.__ojasMongoose = cached;

export async function connectDb(): Promise<typeof mongoose> {
  if (cached.conn) return cached.conn;

  if (!cached.promise) {
    mongoose.set("strictQuery", true);
    cached.promise = mongoose
      .connect(env().MONGODB_URI, {
        bufferCommands: false,
        serverSelectionTimeoutMS: 10_000,
        // Use the system DNS resolver — no custom setServers() needed.
        // Atlas SRV records resolve fine with default DNS on all platforms.
      })
      .then((m) => {
        logger.info({ host: m.connection.host, db: m.connection.name }, "MongoDB connected");
        return m;
      });
  }

  try {
    cached.conn = await cached.promise;
  } catch (err) {
    // Reset so the next request can retry instead of awaiting a rejected promise forever.
    cached.promise = null;
    logger.error({ err }, "MongoDB connection failed");
    throw err;
  }

  return cached.conn;
}

export async function pingDb(): Promise<boolean> {
  const m = await connectDb();
  const db = m.connection.db;
  if (!db) return false;
  const result = await db.admin().ping();
  return result.ok === 1;
}
