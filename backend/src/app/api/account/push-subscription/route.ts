import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "next-auth";
import { connectDb } from "@backend/lib/db";
import { jsonError, parseBody, withErrorHandling } from "@/lib/api";
import { PushSubscriptionModel, UserModel } from "@backend/models";

export const dynamic = "force-dynamic";

const subscriptionSchema = z.object({
  endpoint: z.string().trim().min(1),
  keys: z.object({
    p256dh: z.string().trim().min(1),
    auth: z.string().trim().min(1),
  }),
  preferences: z
    .object({
      promotional: z.boolean().optional().default(true),
      orderUpdates: z.boolean().optional().default(true),
      productLaunches: z.boolean().optional().default(true),
      offers: z.boolean().optional().default(true),
    })
    .optional(),
  userAgent: z.string().optional().default(""),
});

export const POST = withErrorHandling("account/push-subscription/save", async (request: Request) => {
  const { data, response: bad } = await parseBody(request, subscriptionSchema);
  if (bad) return bad;

  await connectDb();

  let userId;
  let email;
  const session = await getServerSession();
  if (session?.user?.email) {
    const userDoc = await UserModel.findOne({ email: session.user.email.toLowerCase() }).select("_id email").lean();
    if (userDoc) {
      userId = userDoc._id;
      email = userDoc.email;
    }
  }

  const existing = await PushSubscriptionModel.findOne({ endpoint: data.endpoint });

  if (existing) {
    existing.keys = data.keys;
    if (userId) existing.user = userId;
    if (email) existing.email = email;
    if (data.preferences) existing.preferences = { ...existing.preferences, ...data.preferences };
    existing.active = true;
    existing.userAgent = data.userAgent || request.headers.get("user-agent") || "";
    await existing.save();
    return NextResponse.json({ success: true, subscription: existing });
  }

  const created = await PushSubscriptionModel.create({
    endpoint: data.endpoint,
    keys: data.keys,
    user: userId,
    email,
    userAgent: data.userAgent || request.headers.get("user-agent") || "",
    preferences: data.preferences ?? {
      promotional: true,
      orderUpdates: true,
      productLaunches: true,
      offers: true,
    },
    active: true,
  });

  return NextResponse.json({ success: true, subscription: created }, { status: 201 });
});
