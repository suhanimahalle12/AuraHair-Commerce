import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { connectDb } from "@backend/lib/db";
import { env } from "@/lib/env";
import { jsonError, parseBody, withErrorHandling } from "@/lib/api";
import { sendEmail } from "@/lib/email";
import { clientIpFrom, rateLimit } from "@backend/lib/rateLimit";
import { forgotPasswordSchema } from "@/lib/validation/auth";
import { logger } from "@/lib/logger";
import { UserModel } from "@backend/models/User";

export const dynamic = "force-dynamic";

const TOKEN_TTL_MS = 60 * 60 * 1000; // 1 hour

/**
 * Always responds 200 with the same body whether or not the email exists —
 * account enumeration must not be possible from this endpoint.
 */
export const POST = withErrorHandling("auth/forgot-password", async (request: Request) => {
  const ip = clientIpFrom(new Headers(request.headers));
  const limited = rateLimit(`forgot:${ip}`, 5, 15 * 60 * 1000);
  if (!limited.ok) {
    return jsonError(
      429,
      "rate_limited",
      "Too many attempts. Please try again in a few minutes.",
      undefined,
      { "Retry-After": String(limited.retryAfterSeconds) },
    );
  }

  const { data, response } = await parseBody(request, forgotPasswordSchema);
  if (response) return response;

  await connectDb();
  const user = await UserModel.findOne({ email: data.email });

  if (user) {
    const token = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    user.set({
      passwordResetTokenHash: tokenHash,
      passwordResetExpiresAt: new Date(Date.now() + TOKEN_TTL_MS),
    });
    await user.save();

    const resetUrl = `${env().NEXT_PUBLIC_SITE_URL}/account/reset-password?token=${token}`;
    await sendEmail({
      to: user.email,
      subject: "Reset your OJAS password",
      text: `We received a request to reset your OJAS password.\n\nReset it here (valid for 1 hour): ${resetUrl}\n\nIf you didn't request this, you can safely ignore this email.`,
      html: `<p>We received a request to reset your OJAS password.</p><p><a href="${resetUrl}">Reset your password</a> (valid for 1 hour).</p><p>If you didn't request this, you can safely ignore this email.</p>`,
    });
    logger.info({ userId: user._id.toString() }, "password reset requested");
  }

  return NextResponse.json({
    message: "If an account exists for that email, a reset link is on its way.",
  });
});
