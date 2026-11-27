import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "next-auth";
import { connectDb } from "@backend/lib/db";
import { jsonError, parseBody, withErrorHandling } from "@/lib/api";
import { NewsletterSubscriberModel, UserModel } from "@backend/models";

export const dynamic = "force-dynamic";

export const GET = withErrorHandling("account/communication-preferences/get", async () => {
  const session = await getServerSession();
  if (!session?.user?.email) return jsonError(401, "unauthorized", "Please sign in to view preferences.");

  await connectDb();
  const user = await UserModel.findOne({ email: session.user.email.toLowerCase() })
    .select("marketingOptIn notificationPreferences")
    .lean();

  if (!user) return jsonError(404, "not_found", "User not found");

  const subscriber = await NewsletterSubscriberModel.findOne({ email: session.user.email.toLowerCase() }).lean();

  return NextResponse.json({
    marketingOptIn: Boolean(user.marketingOptIn && !subscriber?.unsubscribedAt),
    preferences: {
      promotionalEmails: user.notificationPreferences?.promotionalEmails ?? true,
      productLaunchEmails: user.notificationPreferences?.newsletter ?? true,
      offersEmails: user.notificationPreferences?.promotionalEmails ?? true,
      tipsEmails: user.notificationPreferences?.newsletter ?? true,
      orderUpdates: user.notificationPreferences?.orderUpdates ?? true,
      smsNotifications: user.notificationPreferences?.smsNotifications ?? true,
    },
  });
});

const preferencesSchema = z.object({
  marketingOptIn: z.boolean().optional(),
  promotionalEmails: z.boolean().optional(),
  productLaunchEmails: z.boolean().optional(),
  offersEmails: z.boolean().optional(),
  tipsEmails: z.boolean().optional(),
  orderUpdates: z.boolean().optional(),
  smsNotifications: z.boolean().optional(),
});

export const POST = withErrorHandling("account/communication-preferences/update", async (request: Request) => {
  const session = await getServerSession();
  if (!session?.user?.email) return jsonError(401, "unauthorized", "Please sign in to save preferences.");

  const { data, response: bad } = await parseBody(request, preferencesSchema);
  if (bad) return bad;

  await connectDb();
  const user = await UserModel.findOne({ email: session.user.email.toLowerCase() });
  if (!user) return jsonError(404, "not_found", "User not found");

  if (data.marketingOptIn !== undefined) {
    user.marketingOptIn = data.marketingOptIn;
    if (!data.marketingOptIn) {
      await NewsletterSubscriberModel.updateOne(
        { email: user.email.toLowerCase() },
        { $set: { unsubscribedAt: new Date() } }
      );
    } else {
      await NewsletterSubscriberModel.updateOne(
        { email: user.email.toLowerCase() },
        { $set: { unsubscribedAt: null } }
      );
    }
  }

  const currentPrefs = user.notificationPreferences ?? {
    orderUpdates: true,
    promotionalEmails: true,
    smsNotifications: true,
    newsletter: true,
  };

  user.set({
    notificationPreferences: {
      orderUpdates: data.orderUpdates !== undefined ? data.orderUpdates : currentPrefs.orderUpdates,
      promotionalEmails: data.promotionalEmails !== undefined ? data.promotionalEmails : currentPrefs.promotionalEmails,
      smsNotifications: data.smsNotifications !== undefined ? data.smsNotifications : currentPrefs.smsNotifications,
      newsletter: data.productLaunchEmails !== undefined ? data.productLaunchEmails : currentPrefs.newsletter,
    },
  });

  await user.save();

  return NextResponse.json({
    success: true,
    message: "Communication preferences updated successfully.",
    preferences: user.notificationPreferences,
    marketingOptIn: user.marketingOptIn,
  });
});
