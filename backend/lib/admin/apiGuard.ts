import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { jsonError } from "@/lib/api";
import type { UserRole } from "@backend/models/User";
import type { SessionUser } from "@/lib/auth/session";

/**
 * Admin API authorization (CLAUDE.md §4: auth + role protected).
 * Role policy (DECISIONS.md):
 *   support  — read everything; act on orders, reviews and Q&A (service desk)
 *   manager  — everything except Settings writes and admin-user management
 *   owner    — everything
 */

const LEVELS: Record<UserRole, number> = { client: 0, admin: 1 };

export type AdminGuardResult =
  | { user: SessionUser; response: null }
  | { user: null; response: ReturnType<typeof jsonError> };

export async function requireAdminApi(minRole: Exclude<UserRole, "client"> = "admin"): Promise<AdminGuardResult> {
  const session = await getServerSession(authOptions);
  const user = session?.user as SessionUser | undefined;
  if (!user?.id) {
    return { user: null, response: jsonError(401, "unauthenticated", "Sign in required") };
  }
  const userLevel = LEVELS[user.role] ?? 0;
  const minLevel = LEVELS[minRole] ?? 1;
  if (userLevel < minLevel) {
    return { user: null, response: jsonError(403, "forbidden", "Your role can't perform this action") };
  }
  return { user, response: null };
}
