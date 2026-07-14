import pino from "pino";

/**
 * Structured application logger (CLAUDE.md §8: no scattered console.log).
 * Pretty-printed in development, JSON in production/CI.
 */
const isDev = process.env.NODE_ENV !== "production" && process.env.NODE_ENV !== "test";

export const logger = pino({
  level: process.env.LOG_LEVEL ?? "info",
  base: { app: "ojas" },
  ...(isDev
    ? {
        transport: {
          target: "pino-pretty",
          options: { colorize: true, translateTime: "HH:MM:ss" },
        },
      }
    : {}),
});
