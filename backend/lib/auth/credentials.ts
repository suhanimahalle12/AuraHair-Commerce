import { connectDb } from "@backend/lib/db";
import { verifyPassword } from "@/lib/auth/passwords";
import { UserModel, type UserRole } from "@backend/models/User";

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  image?: string;
}

/**
 * Verifies email+password against the Users collection. Kept separate from
 * NextAuth so the logic is unit-testable against a real (in-memory) database.
 * Returns null for unknown email, missing password hash (OAuth-only account),
 * or wrong password — callers must not reveal which.
 */
export async function verifyCredentials(
  email: string,
  password: string,
): Promise<AuthenticatedUser | null> {
  await connectDb();
  const user = await UserModel.findOne({ email: email.toLowerCase().trim() })
    .select("+passwordHash")
    .lean();
  if (!user?.passwordHash) return null;
  if (user.active === false) return null; // deactivated by an owner

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) return null;

  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    ...(user.image ? { image: user.image } : {}),
  };
}
