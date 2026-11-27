import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { connectDb } from "@backend/lib/db";
import { jsonError, parseBody, withErrorHandling } from "@/lib/api";
import { UserModel } from "@backend/models";
import { comparePassword, hashPassword } from "@/lib/auth/passwords";
import { z } from "zod";

export const dynamic = "force-dynamic";

const passwordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(8, "New password must be at least 8 characters long"),
  confirmPassword: z.string().min(1, "Please confirm your new password"),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "New password and confirmation do not match.",
  path: ["confirmPassword"],
});

export const POST = withErrorHandling("account/settings/password", async (request: Request) => {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return jsonError(401, "unauthorized", "Please sign in to change password.");
  }

  const { data, response: bad } = await parseBody(request, passwordSchema);
  if (bad) return bad;

  await connectDb();
  const user = await UserModel.findById(session.user.id).select("+passwordHash");
  if (!user) {
    return jsonError(404, "user_not_found", "User record not found.");
  }

  if (user.passwordHash) {
    const valid = await comparePassword(data.currentPassword, user.passwordHash);
    if (!valid) {
      return jsonError(400, "invalid_current_password", "Current password is incorrect.");
    }
  }

  user.passwordHash = await hashPassword(data.newPassword);
  await user.save();

  return NextResponse.json({ message: "Password updated successfully." });
});
