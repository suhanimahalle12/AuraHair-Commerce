import { connectDb } from "@backend/lib/db";
import { buildRobotsTxt } from "@/lib/robots";
import { SettingsModel } from "@backend/models";

export const dynamic = "force-dynamic";

/** Live robots.txt: owner-edited body + AI-crawler toggles (CLAUDE.md §7). */
export async function GET() {
  await connectDb();
  const settings = await SettingsModel.findOne({ key: "store" }).lean();
  return new Response(buildRobotsTxt(settings), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
