import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "next-auth";
import { Types } from "mongoose";
import { authOptions } from "@/lib/auth/options";
import { connectDb } from "@backend/lib/db";
import { jsonError, parseBody, withErrorHandling } from "@/lib/api";
import { clientIpFrom, rateLimit } from "@backend/lib/rateLimit";
import { ProductModel, QAThreadModel } from "@backend/models";

export const dynamic = "force-dynamic";

const questionSchema = z.object({
  name: z.string().trim().min(2, "Tell us your name").max(80),
  question: z.string().trim().min(10, "Add a little more detail").max(1000),
});

/** Customer questions enter as `pending`; moderation publishes them (Phase 5). */
export const POST = withErrorHandling(
  "products/questions",
  async (request: Request, context: { params: Promise<{ slug: string }> }) => {
    const ip = clientIpFrom(new Headers(request.headers));
    const limited = rateLimit(`qa:${ip}`, 5, 15 * 60 * 1000);
    if (!limited.ok) {
      return jsonError(429, "rate_limited", "Too many questions in a row — please try again shortly.");
    }

    const { data, response } = await parseBody(request, questionSchema);
    if (response) return response;

    const { slug } = await context.params;
    await connectDb();
    const product = await ProductModel.findOne({ slug, status: "active", deletedAt: null })
      .select("_id")
      .lean();
    if (!product) return jsonError(404, "product_not_found", "Product not found");

    const session = await getServerSession(authOptions);
    await QAThreadModel.create({
      product: product._id,
      question: {
        authorName: data.name,
        body: data.question,
        ...(session?.user?.id ? { user: new Types.ObjectId(session.user.id) } : {}),
      },
      status: "pending",
    });

    return NextResponse.json(
      { message: "Thank you — your question is with the atelier and will appear once answered." },
      { status: 201 },
    );
  },
);
