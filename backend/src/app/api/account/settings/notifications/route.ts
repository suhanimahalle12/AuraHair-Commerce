import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { connectDb } from "@backend/lib/db";
import { jsonError, parseBody, withErrorHandling } from "@/lib/api";
import { UserModel } from "@backend/models";
import { z } from "zod";

export const dynamic = "force-dynamic";

const notificationSchema = z.object({
  orderUpdates: z.boolean(),
  promotionalEmails: z.boolean(),
  smsNotifications: z.boolean(),
  newsletter: z.boolean(),
});

export const PATCH = withErrorHandling("account/settings/notifications", async (request: Request) => {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return jsonError(401, "unauthorized", "Please sign in to update notification preferences.");
  }

  const { data, response: bad } = await parseBody(request, notificationSchema);
  if (bad) return bad;

  await connectDb();
  const user = await UserModel.findById(session.user.id);
  if (!user) {
    return jsonError(404, "user_not_found", "User record not found.");
  }

  user.notificationPreferences = data;
  user.marketingOptIn = data.promotionalEmails || data.newsletter;

  await user.save();

  return NextResponse.json({
    message: "Notification preferences saved successfully.",
    notificationPreferences: user.notificationPreferences,
  });
});
