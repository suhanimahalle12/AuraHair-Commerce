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
import { ProgressBar } from "@/components/journal/ProgressBar";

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
    <div>
      <JsonLd graphs={graphs} />
      <ProgressBar />
      <ShareRail title={post.title} path={`/journal/${post.slug}`} />

      {/* ── Article Header ────────────────────────────────────────────── */}
      <header className="mx-auto max-w-[860px] px-6 sm:px-8 pt-[clamp(56px,8vw,112px)] pb-[clamp(40px,6vw,72px)] text-center">
        <Reveal className="flex flex-col items-center gap-6">
          <p className="font-body text-[10.5px] font-600 uppercase tracking-[0.36em] text-oj-gold-text">
            {post.publishedAt
              ? new Date(post.publishedAt).toLocaleDateString("en-IN", { dateStyle: "long" })
              : ""}
            {post.tags[0] ? ` · ${post.tags[0]}` : ""}
          </p>
          <h1 className="font-display font-400 leading-[1.04] tracking-[-0.01em] text-oj-forest text-[clamp(38px,5.6vw,72px)]">
            {post.title}
          </h1>
          {post.excerpt ? (
            <p className="max-w-[620px] font-display text-[clamp(19px,2vw,23px)] font-400 italic leading-[1.55] text-oj-ink/75">
              {post.excerpt}
            </p>
          ) : null}
          {post.seo?.quickAnswer ? (
            <div className="mt-4 max-w-[620px] rounded-[2px] border-l border-oj-gold bg-white px-7 py-5 text-left font-body text-[14px] leading-[1.8] text-oj-ink">
              <span className="font-600 text-oj-forest">Summary: </span>
              {post.seo.quickAnswer}
            </div>
          ) : null}
        </Reveal>
      </header>

      {/* ── Main Layout: Sidebar TOC + Body ───────────────────────────── */}
      <div className="mx-auto max-w-7xl px-6 sm:px-8 lg:px-12 pb-[clamp(72px,10vw,140px)] grid gap-12 lg:grid-cols-[240px_1fr] lg:gap-20">
        {/* Left: TOC sticky sidebar */}
        <aside className="lg:col-span-1">
          {toc.length > 1 ? (
            <nav
              aria-label="Table of contents"
              className="rounded-[2px] border border-oj-taupe/40 bg-white p-6 lg:sticky lg:top-28 lg:border-0 lg:border-l lg:bg-transparent lg:py-2 lg:pl-6 lg:pr-0"
            >
              <p className="oj-eyebrow">
                In this letter
              </p>
              <ol className="mt-5 flex flex-col gap-3.5">
                {toc.map((item) => (
                  <li key={item.id}>
                    <a
                      href={`#${item.id}`}
                      className="font-body text-[13px] font-300 leading-snug text-oj-ink/75 transition-colors duration-300 hover:text-oj-gold-text"
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          ) : null}
        </aside>

        {/* Right: Article content body */}
        <main className="max-w-[740px] lg:col-span-1">
          <article className="prose-ojas">
            <div
              className="flex max-w-[68ch] flex-col gap-6 font-body text-[16px] font-300 leading-[1.9] text-oj-ink/85 [&_a]:text-oj-gold-text [&_a]:underline [&_a]:underline-offset-4 [&_blockquote]:border-l [&_blockquote]:border-oj-gold [&_blockquote]:pl-6 [&_blockquote]:font-display [&_blockquote]:text-[22px] [&_blockquote]:italic [&_blockquote]:leading-[1.5] [&_blockquote]:text-oj-forest [&_em]:italic [&_h2]:mt-10 [&_h2]:scroll-mt-32 [&_h2]:font-display [&_h2]:text-[clamp(28px,3.2vw,36px)] [&_h2]:font-400 [&_h2]:leading-tight [&_h2]:text-oj-forest [&_h3]:mt-4 [&_h3]:font-display [&_h3]:text-[24px] [&_h3]:font-400 [&_h3]:text-oj-forest [&_li]:mt-2 [&_p]:m-0 [&_strong]:font-600 [&_strong]:text-oj-forest [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:marker:text-oj-gold [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:marker:text-oj-gold-text"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          </article>

          {/* Author bios */}
          <aside
            aria-label="About the author"
            className="mt-16 flex items-center gap-6 rounded-[2px] border-y border-oj-taupe/40 py-8"
          >
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-oj-sand font-display text-2xl text-oj-forest">
              {post.author.name.charAt(0)}
            </div>
            <div>
              <p className="font-display text-[22px] font-500 leading-tight text-oj-forest">{post.author.name}</p>
              {post.author.bio ? (
                <p className="mt-1.5 font-body text-[13px] font-300 leading-[1.75] text-oj-muted">
                  {post.author.bio}
                </p>
              ) : null}
            </div>
          </aside>

          {/* citation details if present */}
          {post.seo?.citationSummary ? (
            <p className="mt-8 rounded-[2px] border border-oj-gold/25 bg-oj-sand/30 p-7 font-body text-[14px] leading-[1.8] text-oj-ink/85">
              <span className="font-600 text-oj-forest">In brief: </span>
              {post.seo.citationSummary}
            </p>
          ) : null}

          {/* Comments section */}
          <section aria-labelledby="comments-heading" className="mt-20 border-t border-oj-taupe/40 pt-14">
            <h2 id="comments-heading" className="mb-10 font-display text-[clamp(28px,3.4vw,38px)] font-400 leading-tight text-oj-forest">
              Voices ({approvedComments.length})
            </h2>
            {approvedComments.length > 0 ? (
              <ul className="mb-12 flex flex-col border-t border-oj-taupe/30">
                {approvedComments.map((comment, i) => (
                  <li key={i} className="border-b border-oj-taupe/30 py-6">
                    <p className="font-body text-[14.5px] font-300 leading-[1.8] text-oj-ink/85">
                      {comment.body}
                    </p>
                    <p className="mt-3 font-body text-[10px] font-600 uppercase tracking-[0.22em] text-oj-muted">
                      {comment.authorName} ·{" "}
                      {new Date(comment.createdAt).toLocaleDateString("en-IN", { dateStyle: "medium" })}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mb-10 font-body text-sm font-300 text-oj-muted">
                No comments yet — begin the conversation.
              </p>
            )}
            <CommentForm slug={post.slug} />
          </section>
        </main>
      </div>

      {/* ── Related articles grid ───────────────────────────────────────── */}
      {related.length > 0 ? (
        <section className="border-t border-oj-taupe/30 bg-oj-pearl py-[clamp(72px,10vw,140px)]">
          <div className="mx-auto max-w-7xl px-6 sm:px-8 lg:px-12">
            <h2 className="mb-[clamp(40px,6vw,64px)] font-display font-400 leading-tight text-oj-forest text-[clamp(32px,4.4vw,52px)]">
              Further letters
            </h2>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7">
              {related.map((r) => (
                <Link
                  key={r.slug}
                  href={`/journal/${r.slug}`}
                  className="oj-lift group flex flex-col justify-between rounded-[2px] border border-oj-taupe/40 bg-white p-8 transition-colors duration-500 hover:border-oj-gold/60"
                >
                  <div>
                    <h3 className="font-display text-[24px] font-400 leading-[1.2] text-oj-forest transition-colors duration-500 group-hover:text-oj-gold-text">
                      {r.title}
                    </h3>
                    {r.excerpt ? (
                      <p className="mt-3 font-body text-[13.5px] font-300 leading-[1.75] text-oj-ink/75 line-clamp-3">
                        {r.excerpt}
                      </p>
                    ) : null}
                  </div>
                  <span className="mt-8 border-t border-oj-taupe/30 pt-5 font-body text-[10.5px] font-600 uppercase tracking-[0.24em] text-oj-gold-text transition-all duration-500 group-hover:tracking-[0.3em]">
                    Read article →
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}
