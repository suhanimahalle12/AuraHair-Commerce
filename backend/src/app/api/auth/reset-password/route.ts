import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { connectDb } from "@backend/lib/db";
import { jsonError, parseBody, withErrorHandling } from "@/lib/api";
import { hashPassword } from "@/lib/auth/passwords";
import { clientIpFrom, rateLimit } from "@backend/lib/rateLimit";
import { resetPasswordSchema } from "@/lib/validation/auth";
import { logger } from "@/lib/logger";
import { UserModel } from "@backend/models/User";

export const dynamic = "force-dynamic";

export const POST = withErrorHandling("auth/reset-password", async (request: Request) => {
  const ip = clientIpFrom(new Headers(request.headers));
  const limited = rateLimit(`reset:${ip}`, 5, 15 * 60 * 1000);
  if (!limited.ok) {
    return jsonError(
      429,
      "rate_limited",
      "Too many attempts. Please try again in a few minutes.",
      undefined,
      { "Retry-After": String(limited.retryAfterSeconds) },
    );
  }

  const { data, response } = await parseBody(request, resetPasswordSchema);
  if (response) return response;

  await connectDb();
  const tokenHash = crypto.createHash("sha256").update(data.token).digest("hex");
  const user = await UserModel.findOne({
    passwordResetTokenHash: tokenHash,
    passwordResetExpiresAt: { $gt: new Date() },
  }).select("+passwordResetTokenHash +passwordResetExpiresAt");

  if (!user) {
    return jsonError(
      400,
      "invalid_token",
      "This reset link is invalid or has expired. Please request a new one.",
    );
  }

  user.set({
    passwordHash: await hashPassword(data.password),
    passwordResetTokenHash: undefined,
    passwordResetExpiresAt: undefined,
  });
  await user.save();

  logger.info({ userId: user._id.toString() }, "password reset completed");
  return NextResponse.json({ message: "Your password has been updated. You can sign in now." });
});
