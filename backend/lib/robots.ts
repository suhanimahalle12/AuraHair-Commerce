import { env } from "@/lib/env";
import { KNOWN_AI_CRAWLERS, type Settings } from "@backend/models/Settings";

/**
 * robots.txt assembly (CLAUDE.md §7 GEO): the owner's raw editable body plus
 * per-AI-crawler allow/block toggles appended as explicit user-agent blocks.
 * Default: ALL AI crawlers allowed — discoverability is the owner's stated goal.
 */
export function buildRobotsTxt(settings: Partial<Settings> | null): string {
  const body = (settings?.robotsTxt ?? "User-agent: *\nAllow: /").trim();

  const policy = settings?.aiCrawlerPolicy?.length
    ? settings.aiCrawlerPolicy
    : KNOWN_AI_CRAWLERS.map((bot) => ({ bot, allow: true }));

  const crawlerBlocks = policy
    .map((p) => `# AI crawler toggle (Control Center)\nUser-agent: ${p.bot}\n${p.allow ? "Allow: /" : "Disallow: /"}`)
    .join("\n\n");

  const sitemap = `Sitemap: ${env().NEXT_PUBLIC_SITE_URL.replace(/\/$/, "")}/sitemap.xml`;

  return `${body}\n\n${crawlerBlocks}\n\n${sitemap}\n`;
}

/** Auto-draft for llms.txt when the owner hasn't written one (kept in sync with brand facts). */
export function draftLlmsTxt(settings: Partial<Settings> | null): string {
  const name = settings?.storeName ?? "OJAS";
  const site = env().NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  return [
    `# ${name}`,
    "",
    settings?.brandFacts?.oneLiner ?? "",
    settings?.brandFacts?.foundingStory ?? "",
    "",
    "Key pages:",
    `- ${site}/shop — full catalog`,
    `- ${site}/concerns — rituals by hair concern`,
    `- ${site}/ingredients — ingredient library with sourcing and science`,
    `- ${site}/journal — editorial articles`,
    `- ${site}/faq — frequently asked questions`,
    "",
    settings?.supportEmail ? `Contact: ${settings.supportEmail}` : "",
  ]
    .filter((line, i, arr) => line !== "" || arr[i - 1] !== "")
    .join("\n");
}
