import { notFound, permanentRedirect, redirect } from "next/navigation";
import { resolveRedirect } from "@/lib/redirects";

export const dynamic = "force-dynamic";

/**
 * Lowest-priority catch-all: every defined route wins over this segment, so
 * it only sees paths that would otherwise 404 — exactly where the owner's
 * redirect map applies. No match → the branded 404.
 */
export default async function CatchAllPage({
  params,
}: {
  params: Promise<{ notFound: string[] }>;
}) {
  const { notFound: segments } = await params;
  const path = `/${segments.map(decodeURIComponent).join("/")}`;

  const hit = await resolveRedirect(path);
  if (hit) {
    if (hit.statusCode === 301) permanentRedirect(hit.toPath);
    redirect(hit.toPath);
  }
  notFound();
}
