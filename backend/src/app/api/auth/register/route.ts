import { NextResponse } from "next/server";
import { connectDb } from "@backend/lib/db";
import { jsonError, parseBody, withErrorHandling } from "@/lib/api";
import { hashPassword } from "@/lib/auth/passwords";
import { clientIpFrom, rateLimit } from "@backend/lib/rateLimit";
import { registerSchema } from "@/lib/validation/auth";
import { logger } from "@/lib/logger";
import { UserModel } from "@backend/models/User";
import { LoyaltyAccountModel } from "@backend/models/LoyaltyAccount";

export const dynamic = "force-dynamic";

export const POST = withErrorHandling("auth/register", async (request: Request) => {
  const ip = clientIpFrom(new Headers(request.headers));
  const limited = rateLimit(`register:${ip}`, 5, 15 * 60 * 1000);
  if (!limited.ok) {
    return jsonError(
      429,
      "rate_limited",
      "Too many attempts. Please try again in a few minutes.",
      undefined,
      { "Retry-After": String(limited.retryAfterSeconds) },
    );
  }

  const { data, response } = await parseBody(request, registerSchema);
  if (response) return response;

  await connectDb();

  const existing = await UserModel.findOne({ email: data.email }).lean();
  if (existing) {
    return jsonError(409, "email_taken", "An account with this email already exists", {
      email: "An account with this email already exists",
    });
  }

  const passwordHash = await hashPassword(data.password);
  const user = await UserModel.create({
    name: data.name,
    email: data.email,
    passwordHash,
    role: "client",
    marketingOptIn: data.marketingOptIn,
  });

  // Every customer gets a loyalty account from day one (CLAUDE.md §3.15).
  await LoyaltyAccountModel.create({ user: user._id });

  logger.info({ userId: user._id.toString() }, "customer registered");
  return NextResponse.json({ id: user._id.toString() }, { status: 201 });
});
