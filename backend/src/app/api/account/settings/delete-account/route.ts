import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { connectDb } from "@backend/lib/db";
import { jsonError, withErrorHandling } from "@/lib/api";
import { LoyaltyAccountModel, UserModel } from "@backend/models";

export const dynamic = "force-dynamic";

export const POST = withErrorHandling("account/settings/delete-account", async () => {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return jsonError(401, "unauthorized", "Please sign in to perform this action.");
  }

  await connectDb();
  const userId = session.user.id;

  // Delete loyalty account & deactivate user record
  await Promise.all([
    LoyaltyAccountModel.deleteOne({ user: userId }),
    UserModel.findByIdAndUpdate(userId, {
      active: false,
      name: "Deleted Account",
      email: `deleted_${userId}@ojas.atelier`,
      phone: "",
      image: "",
    }),
  ]);

  return NextResponse.json({
    success: true,
    message: "Your account has been permanently deleted.",
  });
});
