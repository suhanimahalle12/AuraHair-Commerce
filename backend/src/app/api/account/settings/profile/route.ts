import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { connectDb } from "@backend/lib/db";
import { jsonError, parseBody, withErrorHandling } from "@/lib/api";
import { UserModel } from "@backend/models";
import { z } from "zod";

export const dynamic = "force-dynamic";

const profileSchema = z.object({
  name: z.string().trim().min(2, "Full Name must be at least 2 characters").max(80),
  email: z.string().trim().email("Invalid email address"),
  phone: z.string().trim().optional().default(""),
  birthday: z.string().optional().default(""),
  gender: z.string().optional().default(""),
  image: z.string().optional().default(""),
});

export const PATCH = withErrorHandling("account/settings/profile", async (request: Request) => {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return jsonError(401, "unauthorized", "Please sign in to update profile.");
  }

  const { data, response: bad } = await parseBody(request, profileSchema);
  if (bad) return bad;

  await connectDb();

  // If email is changing, ensure it's not taken by another user
  if (data.email.toLowerCase() !== session.user.email?.toLowerCase()) {
    const existing = await UserModel.findOne({
      email: data.email.toLowerCase(),
      _id: { $ne: session.user.id },
    });
    if (existing) {
      return jsonError(409, "email_taken", "That email address is already in use by another account.");
    }
  }

  const user = await UserModel.findById(session.user.id);
  if (!user) {
    return jsonError(404, "user_not_found", "User record not found.");
  }

  user.name = data.name;
  user.email = data.email.toLowerCase();
  user.phone = data.phone;
  user.image = data.image;
  user.gender = data.gender;
  if (data.birthday) {
    user.birthday = new Date(data.birthday);
  }

  await user.save();

  return NextResponse.json({
    message: "Profile updated successfully.",
    profile: {
      name: user.name,
      email: user.email,
      phone: user.phone,
      image: user.image,
      birthday: user.birthday ? new Date(user.birthday).toISOString().split("T")[0] : "",
      gender: user.gender,
    },
  });
});
