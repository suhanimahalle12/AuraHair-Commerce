import { NextResponse } from "next/server";
import { withErrorHandling } from "@/lib/api";
import { searchStore } from "@/lib/search";

export const dynamic = "force-dynamic";

/** Live search — powers both the autocomplete and the results page. */
export const GET = withErrorHandling("search", async (request: Request) => {
  const q = new URL(request.url).searchParams.get("q") ?? "";
  return NextResponse.json(await searchStore(q));
});
