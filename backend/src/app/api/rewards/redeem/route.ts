import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { jsonError, parseBody, withErrorHandling } from "@/lib/api";
import { redeemPoints, RedeemError } from "@/lib/rewards";

export const dynamic = "force-dynamic";

const redeemSchema = z.object({ points: z.number().int().min(100).max(100_000) });

export const POST = withErrorHandling("rewards/redeem", async (request: Request) => {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return jsonError(401, "unauthenticated", "Sign in to redeem points");

  const { data, response } = await parseBody(request, redeemSchema);
  if (response) return response;

  try {
    return NextResponse.json(await redeemPoints(session.user.id, data.points), { status: 201 });
  } catch (err) {
    if (err instanceof RedeemError) return jsonError(400, err.code, err.message);
    throw err;
  }
});
