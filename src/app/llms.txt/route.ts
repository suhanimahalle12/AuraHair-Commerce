import { connectDb } from "@/lib/db";
import { draftLlmsTxt } from "@/lib/robots";
import { SettingsModel } from "@/models";

export const dynamic = "force-dynamic";

/** llms.txt (emerging AI-crawler convention) — owner-edited, auto-drafted from brand facts. */
export async function GET() {
  await connectDb();
  const settings = await SettingsModel.findOne({ key: "store" }).lean();
  const body = settings?.llmsTxt?.trim() ? settings.llmsTxt : draftLlmsTxt(settings);
  return new Response(`${body}\n`, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
