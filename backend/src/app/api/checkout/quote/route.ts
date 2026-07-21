import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { parseBody, withErrorHandling } from "@/lib/api";
import { resolveCartIdentity } from "@/lib/cartIdentity";
import { getCartView } from "@/lib/cartService";
import { buildQuote } from "@/lib/checkout/pricing";
import { quoteRequestSchema } from "@/lib/validation/checkout";
import { getRazorpayKeys, resolveActiveGateway } from "@/lib/payments/keys";
import { connectDb } from "@backend/lib/db";
import { SettingsModel } from "@backend/models";

export const dynamic = "force-dynamic";

/** Live checkout quote: totals, shipping options, coupon state, payment availability. */
export const POST = withErrorHandling("checkout/quote", async (request: Request) => {
  const { data, response } = await parseBody(request, quoteRequestSchema);
  if (response) return response;

  const session = await getServerSession(authOptions);
  const identity = await resolveCartIdentity({ createGuest: false });
  const cart =
    identity.userId || identity.sessionId
      ? await getCartView(identity)
      : { items: [], itemCount: 0, subtotalPaise: 0, freeShippingThresholdPaise: 0, remainingForFreeShippingPaise: 0 };

  const quote = await buildQuote(cart, {
    couponCode: data.couponCode || undefined,
    userId: session?.user?.id,
    email: data.email ?? session?.user?.email ?? undefined,
    state: data.state,
  });

  await connectDb();
  const settings = await SettingsModel.findOne({ key: "store" }).select("codEnabled").lean();
  const gateway = await resolveActiveGateway();

  return NextResponse.json({
    cart,
    quote,
    payment: {
      gateway,
      razorpayKeyId: gateway === "razorpay" ? (await getRazorpayKeys()).keyId : undefined,
      codEnabled: settings?.codEnabled ?? false,
    },
  });
});
