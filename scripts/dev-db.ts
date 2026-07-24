/* eslint-disable no-console -- standalone CLI script, console is its UI */
/**
 * Local development database fallback for machines without Docker.
 * Starts a persistent-storage MongoDB (via mongodb-memory-server's managed
 * binary) on the same URI the app expects: mongodb://localhost:27017/ojas.
 *
 * Usage: npm run dev:db   (keep it running in its own terminal)
 * Data persists in .mongo-data/ between runs.
 * With Docker available, prefer: docker compose up -d
 */
import { mkdirSync, existsSync, rmSync } from "node:fs";
import path from "node:path";
import { MongoMemoryServer } from "mongodb-memory-server";

async function main() {
  const dbPath = path.resolve(process.cwd(), ".mongo-data");
  mkdirSync(dbPath, { recursive: true });

  const lockFile = path.resolve(dbPath, "mongod.lock");
  if (existsSync(lockFile)) {
    try {
      rmSync(lockFile, { force: true });
    } catch { }
  }

  let server: MongoMemoryServer;
  try {
    server = await MongoMemoryServer.create({
      instance: {
        port: 27017,
        dbName: "ojas",
        dbPath,
        storageEngine: "wiredTiger",
        launchTimeout: 10000,
        args: ["--logpath", path.resolve(dbPath, "mongod.log")],
      },
    });
  } catch {
    console.warn("[dev-db] Port 27017 unavailable — starting database fallback on dynamic port...");
    server = await MongoMemoryServer.create({
      instance: {
        dbName: "ojas",
        launchTimeout: 30000,
      },
    });
  }

  console.log(`[dev-db] MongoDB running at ${server.getUri()} (data: ${dbPath})`);
  console.log("[dev-db] Press Ctrl+C to stop.");

  const shutdown = async () => {
    console.log("\n[dev-db] Stopping MongoDB...");
    await server.stop();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((err) => {
  console.error("[dev-db] Failed to start MongoDB:", err);
  process.exit(1);
});
