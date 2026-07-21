import { connectDb } from "@backend/lib/db";
import { RedirectModel } from "@backend/models";

/**
 * Owner-managed redirect resolution (CLAUDE.md §7). Matched paths are
 * normalized: lowercase, no trailing slash (except root). Next.js expresses
 * 301/302 as their method-preserving equivalents 308/307 — identical SEO
 * treatment (DECISIONS.md).
 */

export function normalizePath(path: string): string {
  const lower = path.toLowerCase().split("?")[0] ?? "/";
  return lower.length > 1 ? lower.replace(/\/+$/, "") : "/";
}

export async function resolveRedirect(
  path: string,
): Promise<{ toPath: string; statusCode: 301 | 302 } | null> {
  await connectDb();
  const hit = await RedirectModel.findOne({ fromPath: normalizePath(path), active: true }).lean();
  return hit ? { toPath: hit.toPath, statusCode: hit.statusCode } : null;
}
