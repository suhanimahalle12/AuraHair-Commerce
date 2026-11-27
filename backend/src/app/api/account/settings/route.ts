import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { connectDb } from "@backend/lib/db";
import { jsonError, withErrorHandling } from "@/lib/api";
import { UserModel } from "@backend/models";

export const dynamic = "force-dynamic";

export const GET = withErrorHandling("account/settings/get", async () => {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return jsonError(401, "unauthorized", "Please sign in to view settings.");
  }

  await connectDb();
  const user = await UserModel.findById(session.user.id)
    .select("name email phone image birthday gender notificationPreferences addresses marketingOptIn")
    .lean();

  if (!user) {
    return jsonError(404, "user_not_found", "User record not found.");
  }

  return NextResponse.json({
    profile: {
      name: user.name,
      email: user.email,
      phone: user.phone || "",
      image: user.image || "",
      birthday: user.birthday ? new Date(user.birthday).toISOString().split("T")[0] : "",
      gender: user.gender || "",
    },
    notificationPreferences: user.notificationPreferences || {
      orderUpdates: true,
      promotionalEmails: true,
      smsNotifications: true,
      newsletter: true,
    },
    addresses: user.addresses || [],
  });
});
