import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDb } from "@backend/lib/db";
import { jsonError, parseBody, withErrorHandling } from "@/lib/api";
import { clientIpFrom, rateLimit } from "@backend/lib/rateLimit";
import { emailSchema } from "@/lib/validation/auth";
import { NewsletterSubscriberModel } from "@backend/models";

export const dynamic = "force-dynamic";

const subscribeSchema = z.object({
  email: emailSchema,
  source: z.string().max(40).optional(),
});

export const POST = withErrorHandling("newsletter/subscribe", async (request: Request) => {
  const ip = clientIpFrom(new Headers(request.headers));
  const limited = rateLimit(`newsletter:${ip}`, 5, 15 * 60 * 1000);
  if (!limited.ok) {
    return jsonError(429, "rate_limited", "Too many attempts. Please try again shortly.", undefined, {
      "Retry-After": String(limited.retryAfterSeconds),
    });
  }

  const { data, response } = await parseBody(request, subscribeSchema);
  if (response) return response;

  await connectDb();
  await NewsletterSubscriberModel.updateOne(
    { email: data.email },
    { $setOnInsert: { email: data.email, source: data.source ?? "footer" }, $set: { unsubscribedAt: null } },
    { upsert: true },
  );

  return NextResponse.json({ message: "Welcome to the letters. One a month, no noise." });
});
