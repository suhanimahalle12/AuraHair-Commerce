import crypto from "node:crypto";
import { cookies } from "next/headers";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { GUEST_CART_COOKIE, mergeGuestCartIntoUser, type CartIdentity } from "@/lib/cartService";

/**
 * Resolves who the cart belongs to. Route-handler only (sets/clears cookies).
 * Logged-in wins; a lingering guest cart is merged into the user cart on
 * first authenticated access, then its cookie is dropped.
 */
export async function resolveCartIdentity(options: { createGuest: boolean }): Promise<CartIdentity> {
  const session = await getServerSession(authOptions);
  const store = await cookies();
  const guestId = store.get(GUEST_CART_COOKIE)?.value;

  if (session?.user?.id) {
    if (guestId) {
      await mergeGuestCartIntoUser(session.user.id, guestId);
      store.delete(GUEST_CART_COOKIE);
    }
    return { userId: session.user.id };
  }

  if (guestId) return { sessionId: guestId };

  if (options.createGuest) {
    const sessionId = crypto.randomUUID();
    store.set(GUEST_CART_COOKIE, sessionId, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    return { sessionId };
  }

  return {};
}
