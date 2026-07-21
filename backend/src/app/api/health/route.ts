import { NextResponse } from "next/server";
import { pingDb } from "@backend/lib/db";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

/** Health check: process is up + database reachable (CLAUDE.md §8). */
export async function GET() {
  try {
    const dbOk = await pingDb();
    return NextResponse.json(
      { ok: dbOk, db: dbOk ? "connected" : "unreachable", time: new Date().toISOString() },
      { status: dbOk ? 200 : 503 },
    );
  } catch (err) {
    logger.error({ err }, "health check failed");
    return NextResponse.json(
      { ok: false, db: "unreachable", time: new Date().toISOString() },
      { status: 503 },
    );
  }
}
