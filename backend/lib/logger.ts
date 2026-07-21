import pino from "pino";
import pretty from "pino-pretty";

/**
 * Structured application logger (CLAUDE.md §8: no scattered console.log).
 * Pretty-printed in development, JSON in production/CI.
 *
 * NOTE: pino's `transport` option runs the target (pino-pretty) in a worker
 * thread via thread-stream. Next.js already runs server code inside worker
 * threads that are recycled on every Fast Refresh, orphaning that transport
 * worker — the next log call then throws "the worker has exited" (which
 * surfaces at whatever line logs first, e.g. the post-connect DB log, making
 * it look like a Mongo failure). We therefore run pino-pretty as an in-process
 * synchronous stream instead, which has no worker thread to lose.
 */
const isDev = process.env.NODE_ENV !== "production" && process.env.NODE_ENV !== "test";

const options = { level: process.env.LOG_LEVEL ?? "info", base: { app: "ojas" } };

export const logger = isDev
  ? pino(options, pretty({ colorize: true, translateTime: "HH:MM:ss" }))
  : pino(options);
