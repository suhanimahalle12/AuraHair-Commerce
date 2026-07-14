import { NextResponse } from "next/server";
import { ZodError, type ZodSchema } from "zod";
import { logger } from "@/lib/logger";

/**
 * The one API error/response convention (CLAUDE.md §0.6).
 * Success: NextResponse.json(data, { status }).
 * Failure: { error: { code, message, fields? } } with a matching HTTP status.
 */

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    fields?: Record<string, string>;
  };
}

export function jsonError(
  status: number,
  code: string,
  message: string,
  fields?: Record<string, string>,
  headers?: Record<string, string>,
): NextResponse<ApiErrorBody> {
  return NextResponse.json({ error: { code, message, ...(fields ? { fields } : {}) } }, {
    status,
    headers,
  });
}

/** Parses a request body against a Zod schema; returns data or a ready 400 response. */
export async function parseBody<T>(
  request: Request,
  schema: ZodSchema<T>,
): Promise<{ data: T; response: null } | { data: null; response: NextResponse<ApiErrorBody> }> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return { data: null, response: jsonError(400, "invalid_json", "Request body must be JSON") };
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const path = issue.path.join(".") || "_";
      if (!fields[path]) fields[path] = issue.message;
    }
    return {
      data: null,
      response: jsonError(400, "validation_error", "Please correct the highlighted fields", fields),
    };
  }
  return { data: parsed.data, response: null };
}

/**
 * Wraps a route handler with the universal catch-all so no unhandled rejection
 * ever produces a blank 500 (CLAUDE.md §8).
 */
export function withErrorHandling<Args extends unknown[]>(
  name: string,
  handler: (...args: Args) => Promise<NextResponse>,
): (...args: Args) => Promise<NextResponse> {
  return async (...args: Args) => {
    try {
      return await handler(...args);
    } catch (err) {
      if (err instanceof ZodError) {
        return jsonError(400, "validation_error", "Invalid input");
      }
      logger.error({ err, route: name }, "unhandled API error");
      return jsonError(500, "internal_error", "Something went wrong on our side. Please try again.");
    }
  };
}
