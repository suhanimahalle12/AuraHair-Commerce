import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getJournalPost } from "@/lib/catalog";
import { seoToMetadata } from "@/lib/seo";
import { articleJsonLd, composePageJsonLd } from "@/lib/jsonld";
import { JsonLd } from "@/components/seo/JsonLd";
import { Reveal } from "@/components/ui/Reveal";
import { ShareRail } from "@/components/layout/ShareRail";
import { CommentForm } from "@/components/journal/CommentForm";

export const revalidate = 300;

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const data = await getJournalPost(slug);
  if (!data) return { title: "Article not found | OJAS" };
  return seoToMetadata(data.post.seo, {
    title: `${data.post.title} | OJAS Journal`,
    description: data.post.excerpt ?? "",
    path: `/journal/${data.post.slug}`,
    image: data.post.featuredImage?.url,
  });
}

/** Injects heading ids for the TOC (admin-authored HTML, bounded volume). */
function buildToc(content: string): { html: string; toc: { id: string; label: string }[] } {
  const toc: { id: string; label: string }[] = [];
  const html = content.replace(/<h2>([\s\S]*?)<\/h2>/gi, (_m, inner: string) => {
    const label = inner.replace(/<[^>]+>/g, "").trim();
    const id = `s-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 60)}`;
    toc.push({ id, label });
    return `<h2 id="${id}">${inner}</h2>`;
  });
  return { html, toc };
}

export default async function JournalArticlePage({ params }: PageProps) {
  const { slug } = await params;
  const data = await getJournalPost(slug);
  if (!data) notFound();
  const { post, related } = data;
  const { html, toc } = buildToc(post.content ?? "");
  const approvedComments = post.comments.filter((c) => c.status === "approved");

  const graphs = composePageJsonLd({
    primary: articleJsonLd(post),
    seo: post.seo,
    breadcrumbs: [
      { name: "Home", path: "/" },
      { name: "Journal", path: "/journal" },
      { name: post.title, path: `/journal/${post.slug}` },
    ],
  });

  return (
    <div className="mx-auto max-w-5xl px-6 py-14">
      <JsonLd graphs={graphs} />
      <ShareRail title={post.title} path={`/journal/${post.slug}`} />
      <article>
        <header className="mb-12 text-center">
          <Reveal className="flex flex-col items-center gap-4">
            <p className="font-body text-[11px] font-600 uppercase tracking-[0.42em] text-oj-gold">
              {post.publishedAt
                ? new Date(post.publishedAt).toLocaleDateString("en-IN", { dateStyle: "long" })
                : ""}
              {post.tags[0] ? ` · ${post.tags[0]}` : ""}
            </p>
            <h1 className="max-w-3xl font-display text-4xl font-500 leading-tight text-oj-forest sm:text-5xl">
              {post.title}
            </h1>
            {post.excerpt ? (
              <p className="max-w-2xl font-body text-sm font-300 leading-relaxed text-oj-ink/70">
                {post.excerpt}
              </p>
            ) : null}
            {post.seo?.quickAnswer ? (
              <p className="mt-2 max-w-2xl border-l-2 border-oj-gold bg-white/40 px-6 py-4 text-left font-body text-sm leading-relaxed text-oj-ink">
                {post.seo.quickAnswer}
              </p>
            ) : null}
          </Reveal>
        </header>

        <div className="grid gap-12 lg:grid-cols-4">
          <div className="flex flex-col gap-8 lg:col-span-1">
            {toc.length > 1 ? (
              <nav aria-label="Table of contents" className="border border-oj-forest/15 bg-white/40 p-6 lg:sticky lg:top-28">
                <p className="font-body text-[11px] font-700 uppercase tracking-[0.28em] text-oj-gold">
                  In this letter
                </p>
                <ol className="mt-4 flex flex-col gap-2.5">
                  {toc.map((item) => (
                    <li key={item.id}>
                      <a
                        href={`#${item.id}`}
                        className="font-body text-sm font-300 text-oj-ink/75 underline-offset-4 transition-colors hover:text-oj-gold hover:underline"
                      >
                        {item.label}
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>
            ) : null}
          </div>

          <div className="lg:col-span-3">
            <div
              className="flex flex-col gap-5 font-body text-[16px] font-300 leading-[1.85] text-oj-ink/90 [&_em]:italic [&_h2]:mt-4 [&_h2]:font-display [&_h2]:text-2xl [&_h2]:font-500 [&_h2]:text-oj-forest [&_p]:m-0 [&_strong]:font-600 [&_strong]:text-oj-forest"
              dangerouslySetInnerHTML={{ __html: html }}
            />

            {/* Author card */}
            <aside aria-label="About the author" className="mt-12 flex items-center gap-5 border border-oj-forest/15 bg-white/40 p-7">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-oj-forest font-display text-xl text-oj-sand">
                {post.author.name.charAt(0)}
              </div>
              <div>
                <p className="font-body text-sm font-700 text-oj-forest">{post.author.name}</p>
                {post.author.bio ? (
                  <p className="mt-1 font-body text-xs font-300 leading-relaxed text-oj-ink/70">
                    {post.author.bio}
                  </p>
                ) : null}
              </div>
            </aside>

            {/* Citation summary (GEO) */}
            {post.seo?.citationSummary ? (
              <p className="mt-8 border border-oj-gold/30 bg-oj-sand/30 p-6 font-body text-sm leading-relaxed text-oj-ink">
                <span className="font-600 text-oj-forest">In brief: </span>
                {post.seo.citationSummary}
              </p>
            ) : null}
          </div>
        </div>
      </article>

      {related.length > 0 ? (
        <section aria-labelledby="related-articles" className="mt-20 border-t border-oj-forest/10 pt-14">
          <h2 id="related-articles" className="mb-8 font-display text-2xl font-500 text-oj-forest">
            Further letters
          </h2>
          <div className="grid gap-6 md:grid-cols-3">
            {related.map((r) => (
              <Link
                key={r.slug}
                href={`/journal/${r.slug}`}
                className="group border border-oj-forest/15 bg-white/40 p-7 transition-colors hover:border-oj-gold/50"
              >
                <h3 className="font-display text-xl font-500 leading-snug text-oj-forest transition-colors group-hover:text-oj-gold">
                  {r.title}
                </h3>
                {r.excerpt ? (
                  <p className="mt-2 font-body text-xs font-300 leading-relaxed text-oj-ink/75 line-clamp-3">
                    {r.excerpt}
                  </p>
                ) : null}
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <section aria-labelledby="comments-heading" className="mt-20 border-t border-oj-forest/10 pt-14">
        <h2 id="comments-heading" className="mb-8 font-display text-2xl font-500 text-oj-forest">
          Voices ({approvedComments.length})
        </h2>
        {approvedComments.length > 0 ? (
          <ul className="mb-10 flex max-w-2xl flex-col gap-6">
            {approvedComments.map((comment, i) => (
              <li key={i} className="border-b border-oj-forest/10 pb-6">
                <p className="font-body text-sm font-300 leading-relaxed text-oj-ink/85">
                  {comment.body}
                </p>
                <p className="mt-2 font-body text-[11px] font-600 uppercase tracking-[0.18em] text-oj-ink/75">
                  {comment.authorName} ·{" "}
                  {new Date(comment.createdAt).toLocaleDateString("en-IN", { dateStyle: "medium" })}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mb-8 font-body text-sm font-300 text-oj-ink/75">
            No comments yet — begin the conversation.
          </p>
        )}
        <CommentForm slug={post.slug} />
      </section>
    </div>
  );
}
