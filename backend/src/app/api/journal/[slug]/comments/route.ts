import { NextResponse } from "next/server";
import { z } from "zod";
import { Types } from "mongoose";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { connectDb } from "@backend/lib/db";
import { jsonError, parseBody, withErrorHandling } from "@/lib/api";
import { clientIpFrom, rateLimit } from "@backend/lib/rateLimit";
import { BlogPostModel } from "@backend/models";

export const dynamic = "force-dynamic";

const commentSchema = z.object({
  name: z.string().trim().min(2, "Tell us your name").max(80),
  body: z.string().trim().min(5, "Add a little more").max(2000),
});

/** Journal comments enter as `pending`; moderation publishes them (Phase 5). */
export const POST = withErrorHandling(
  "journal/comments",
  async (request: Request, context: { params: Promise<{ slug: string }> }) => {
    const ip = clientIpFrom(new Headers(request.headers));
    const limited = rateLimit(`comment:${ip}`, 5, 15 * 60 * 1000);
    if (!limited.ok) {
      return jsonError(429, "rate_limited", "Too many comments in a row — please try again shortly.");
    }

    const { data, response } = await parseBody(request, commentSchema);
    if (response) return response;

    const { slug } = await context.params;
    await connectDb();
    const session = await getServerSession(authOptions);

    const updated = await BlogPostModel.updateOne(
      { slug, status: "published", deletedAt: null },
      {
        $push: {
          comments: {
            authorName: data.name,
            body: data.body,
            status: "pending",
            createdAt: new Date(),
            ...(session?.user?.id ? { user: new Types.ObjectId(session.user.id) } : {}),
            ...(session?.user?.email ? { email: session.user.email } : {}),
          },
        },
      },
    );
    if (updated.matchedCount === 0) return jsonError(404, "post_not_found", "Article not found");

    return NextResponse.json(
      { message: "Thank you — your comment will appear once it clears moderation." },
      { status: 201 },
    );
  },
);
