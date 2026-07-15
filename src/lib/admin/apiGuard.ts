import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { jsonError } from "@/lib/api";
import type { UserRole } from "@/models/User";
import type { SessionUser } from "@/lib/auth/session";

/**
 * Admin API authorization (CLAUDE.md §4: auth + role protected).
 * Role policy (DECISIONS.md):
 *   support  — read everything; act on orders, reviews and Q&A (service desk)
 *   manager  — everything except Settings writes and admin-user management
 *   owner    — everything
 */

const LEVELS: Record<UserRole, number> = { customer: 0, support: 1, manager: 2, owner: 3 };

export type AdminGuardResult =
  | { user: SessionUser; response: null }
  | { user: null; response: ReturnType<typeof jsonError> };

export async function requireAdminApi(minRole: Exclude<UserRole, "customer"> = "support"): Promise<AdminGuardResult> {
  const session = await getServerSession(authOptions);
  const user = session?.user as SessionUser | undefined;
  if (!user?.id) {
    return { user: null, response: jsonError(401, "unauthenticated", "Sign in required") };
  }
  if (LEVELS[user.role] < LEVELS[minRole]) {
    return { user: null, response: jsonError(403, "forbidden", "Your role can't perform this action") };
  }
  return { user, response: null };
}
