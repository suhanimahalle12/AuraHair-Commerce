import { NextResponse } from "next/server";
import { z } from "zod";
import { parseBody, withErrorHandling } from "@/lib/api";
import { recommendRitual, SCALP_STATES } from "@/lib/ritual";

export const dynamic = "force-dynamic";

const answersSchema = z.object({
  concernSlug: z.string().min(1),
  hairType: z.enum(["straight", "wavy", "curly", "coily"]),
  scalpState: z.enum(SCALP_STATES),
});

export const POST = withErrorHandling("ritual/recommend", async (request: Request) => {
  const { data, response } = await parseBody(request, answersSchema);
  if (response) return response;
  const steps = await recommendRitual(data);
  return NextResponse.json({ steps });
});
