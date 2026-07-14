import { NextResponse } from "next/server";
import { withErrorHandling } from "@/lib/api";
import { resolveCartIdentity } from "@/lib/cartIdentity";
import { getCartView, getEmptyCartView } from "@/lib/cartService";

export const dynamic = "force-dynamic";

export const GET = withErrorHandling("cart/get", async () => {
  const identity = await resolveCartIdentity({ createGuest: false });
  if (!identity.userId && !identity.sessionId) {
    return NextResponse.json(await getEmptyCartView());
  }
  return NextResponse.json(await getCartView(identity));
});
