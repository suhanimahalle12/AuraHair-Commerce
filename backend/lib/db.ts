import mongoose from "mongoose";
import path from "node:path";
import { existsSync } from "node:fs";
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
        mongoServer?: unknown;
      }
    | undefined;
}

const cached = globalThis.__ojasMongoose ?? { conn: null, promise: null };
globalThis.__ojasMongoose = cached;

function getWorkspaceRootDir(): string {
  const cwd = process.cwd();
  if (existsSync(path.join(cwd, "frontend")) && existsSync(path.join(cwd, "backend"))) {
    return cwd;
  }
  if (existsSync(path.join(cwd, "..", "frontend")) && existsSync(path.join(cwd, "..", "backend"))) {
    return path.resolve(cwd, "..");
  }
  return cwd;
}

async function startEmbeddedMongo(): Promise<typeof mongoose> {
  if (!cached.mongoServer) {
    logger.info("Local MongoDB server not detected. Starting embedded database fallback...");
    try {
      const { MongoMemoryServer } = await import("mongodb-memory-server");
      const { mkdirSync, existsSync, rmSync } = await import("node:fs");

      const rootDir = getWorkspaceRootDir();
      const dbPath = path.resolve(rootDir, ".mongo-data");
      try {
        mkdirSync(dbPath, { recursive: true });
        const lockFile = path.resolve(dbPath, "mongod.lock");
        if (existsSync(lockFile)) {
          try {
            rmSync(lockFile, { force: true });
          } catch {}
        }
      } catch {}

      try {
        cached.mongoServer = await MongoMemoryServer.create({
          instance: {
            port: 27017,
            dbName: "ojas",
            dbPath,
            storageEngine: "wiredTiger",
            launchTimeout: 60000,
          },
        });
      } catch {
        cached.mongoServer = await MongoMemoryServer.create({
          instance: {
            dbName: "ojas",
            launchTimeout: 60000,
          },
        });
      }
    } catch (e) {
      logger.error({ err: e }, "Failed to start embedded MongoDB");
      throw e;
    }
  }

  const server = cached.mongoServer as { getUri: () => string };
  const baseUri = server.getUri();
  const uri = baseUri.includes("/ojas") ? baseUri : `${baseUri.replace(/\/$/, "")}/ojas`;
  mongoose.set("strictQuery", true);
  const m = await mongoose.connect(uri, {
    bufferCommands: false,
    serverSelectionTimeoutMS: 10_000,
  });
  logger.info({ host: m.connection.host, db: m.connection.name }, "Embedded MongoDB connected");
  return m;
}

export async function connectDb(): Promise<typeof mongoose> {
  if (cached.conn) return cached.conn;

  if (!cached.promise) {
    mongoose.set("strictQuery", true);
    const targetUri = env().MONGODB_URI;
    const isLocal = targetUri.includes("127.0.0.1") || targetUri.includes("localhost");

    cached.promise = (async () => {
      let m: typeof mongoose;
      try {
        m = await mongoose.connect(targetUri, {
          bufferCommands: false,
          serverSelectionTimeoutMS: isLocal ? 2000 : 10_000,
        });
        logger.info({ host: m.connection.host, db: m.connection.name }, "MongoDB connected");
      } catch (err) {
        const error = err as Error & { code?: string };
        if (
          isLocal &&
          (error?.name === "MongooseServerSelectionError" ||
            error?.code === "ECONNREFUSED" ||
            String(error?.message || "").includes("ECONNREFUSED"))
        ) {
          m = await startEmbeddedMongo();
        } else {
          throw err;
        }
      }
      return m;
    })();
  }

  try {
    cached.conn = await cached.promise;
  } catch (err) {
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
