import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth/options";
import type { UserRole } from "@/models/User";

/** Roles allowed into the admin panel (owner > manager > support). */
export const ADMIN_ROLES: readonly UserRole[] = ["owner", "manager", "support"] as const;

export interface SessionUser {
  id: string;
  name?: string | null;
  email?: string | null;
  image?: string | null;
  role: UserRole;
}

export function isAdminRole(role: UserRole | undefined): boolean {
  return role !== undefined && ADMIN_ROLES.includes(role);
}

/** Current session user, or null. Server components / route handlers only. */
export async function getSessionUser(): Promise<SessionUser | null> {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return null;
  return session.user as SessionUser;
}

/** Redirects to login (preserving destination) when unauthenticated. */
export async function requireUser(callbackPath: string): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect(`/account/login?callbackUrl=${encodeURIComponent(callbackPath)}`);
  return user;
}

/** Admin-gate for server components: login redirect, then role check. */
export async function requireAdmin(callbackPath: string): Promise<SessionUser> {
  const user = await requireUser(callbackPath);
  if (!isAdminRole(user.role)) redirect("/");
  return user;
}
