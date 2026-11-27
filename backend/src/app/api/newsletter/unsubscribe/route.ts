import { NextResponse } from "next/server";
import { connectDb } from "@backend/lib/db";
import { jsonError, withErrorHandling } from "@/lib/api";
import { NewsletterSubscriberModel, UserModel } from "@backend/models";

export const dynamic = "force-dynamic";

export const GET = withErrorHandling("newsletter/unsubscribe/get", async (request: Request) => {
  const url = new URL(request.url);
  const email = url.searchParams.get("email")?.trim().toLowerCase();

  if (!email) return jsonError(400, "invalid_email", "Email parameter is required");

  await connectDb();
  await Promise.all([
    NewsletterSubscriberModel.updateOne({ email }, { $set: { unsubscribedAt: new Date() } }),
    UserModel.updateOne({ email }, { $set: { marketingOptIn: false } }),
  ]);

  return NextResponse.json({
    success: true,
    message: `You have successfully unsubscribed ${email} from OJAS marketing emails.`,
  });
});

export const POST = withErrorHandling("newsletter/unsubscribe/post", async (request: Request) => {
  let body: { email?: string } = {};
  try {
    body = await request.json();
  } catch {
    // ignore
  }

  const email = body.email?.trim().toLowerCase();
  if (!email) return jsonError(400, "invalid_email", "Email is required");

  await connectDb();
  await Promise.all([
    NewsletterSubscriberModel.updateOne({ email }, { $set: { unsubscribedAt: new Date() } }),
    UserModel.updateOne({ email }, { $set: { marketingOptIn: false } }),
  ]);

  return NextResponse.json({
    success: true,
    message: `You have successfully unsubscribed ${email} from OJAS marketing emails.`,
  });
});
