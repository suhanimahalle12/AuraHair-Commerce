import type { Metadata } from "next";
import Link from "next/link";
import { getJournalPage } from "@/lib/catalog";
import { Reveal } from "@/components/ui/Reveal";
import { Pagination } from "@/components/shop/Pagination";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "The Journal | OJAS",
  description:
    "Letters from the atelier: craft, ingredient science, honest claims and seasonal hair rituals.",
};

type SearchParams = Record<string, string | string[] | undefined>;

export default async function JournalPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const pageNum = Math.max(1, Number(Array.isArray(params.page) ? params.page[0] : params.page) || 1);
  const { posts, pageCount } = await getJournalPage(pageNum);

  const featured = posts[0];
  const remaining = posts.slice(1);

  return (
    <div className="mx-auto max-w-7xl px-6 py-14">
      {/* ── Header ────────────────────────────────────────────────────── */}
      <header className="mb-14 text-center">
        <p className="font-body text-[11px] font-600 uppercase tracking-[0.24em] text-oj-gold-text mb-3">
          The Journal
        </p>
        <h1 className="font-display font-500 leading-none text-oj-forest text-[clamp(40px,6vw,72px)]">
          Letters from the atelier
        </h1>
        <p className="mt-4 mx-auto max-w-[460px] font-body text-sm font-300 leading-relaxed text-oj-ink/70">
          Craft notes, ingredient science and seasonal rituals — written slowly, claimed honestly.
        </p>
      </header>

      {/* ── Featured Post (Only on page 1) ──────────────────────────────── */}
      {featured && pageNum === 1 ? (
        <Reveal className="mb-14">
          <article className="grid items-center gap-8 rounded-2xl border border-oj-forest/12 bg-[#FBF8F1] p-8 lg:grid-cols-[1.1fr_0.9fr] lg:p-12">
            {/* Featured image placeholder/accent container */}
            <div
              className="relative aspect-[16/10] overflow-hidden rounded-xl bg-gradient-to-br from-[#EDE4D2] to-[#cdbf9f] lg:aspect-square"
            >
              <div
                aria-hidden="true"
                className="absolute inset-0"
                style={{
                  background:
                    "radial-gradient(circle at 40% 35%, rgba(251,248,241,0.5), transparent 60%)",
                }}
              />
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="font-display text-[64px] italic text-oj-forest/15 select-none">
                  OJAS
                </span>
              </div>
            </div>

            {/* Featured details */}
            <div className="flex flex-col gap-4">
              <p className="font-body text-[11px] font-600 uppercase tracking-[0.22em] text-oj-gold">
                Featured Letter ·{" "}
                {featured.publishedAt
                  ? new Date(featured.publishedAt).toLocaleDateString("en-IN", { dateStyle: "long" })
                  : ""}
              </p>
              <Link href={`/journal/${featured.slug}`}>
                <h2 className="font-display text-[clamp(28px,4vw,44px)] font-500 leading-tight text-oj-forest transition-colors hover:text-oj-gold">
                  {featured.title}
                </h2>
              </Link>
              {featured.excerpt ? (
                <p className="font-body text-base font-300 leading-relaxed text-oj-ink/70">
                  {featured.excerpt}
                </p>
              ) : null}
              <div className="mt-4 flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-oj-forest font-display text-sm text-oj-sand">
                  {featured.author.name.charAt(0)}
                </div>
                <span className="font-body text-xs font-500 text-oj-ink/75">
                  By {featured.author.name}
                </span>
              </div>
              <div className="mt-2">
                <Link
                  href={`/journal/${featured.slug}`}
                  className="inline-block border border-oj-forest bg-oj-forest px-8 py-3.5 font-body text-[11px] font-600 uppercase tracking-[0.2em] text-oj-sand transition-colors duration-500 hover:bg-oj-forest-deep"
                >
                  Read letter
                </Link>
              </div>
            </div>
          </article>
        </Reveal>
      ) : null}

      {/* ── Remaining Posts Grid ────────────────────────────────────────── */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {(pageNum === 1 ? remaining : posts).map((post, i) => (
          <Reveal key={post.slug} delay={i * 0.06}>
            <article className="group flex h-full flex-col justify-between border border-oj-forest/12 rounded-2xl bg-[#FBF8F1] p-8 transition-colors hover:border-oj-gold">
              <div>
                <p className="font-body text-[11px] font-600 uppercase tracking-[0.2em] text-oj-gold">
                  {post.publishedAt
                    ? new Date(post.publishedAt).toLocaleDateString("en-IN", { dateStyle: "long" })
                    : ""}
                  {post.tags[0] ? ` · ${post.tags[0]}` : ""}
                </p>
                <Link href={`/journal/${post.slug}`}>
                  <h2 className="mt-4 font-display text-[24px] font-500 leading-snug text-oj-forest transition-colors hover:text-oj-gold">
                    {post.title}
                  </h2>
                </Link>
                {post.excerpt ? (
                  <p className="mt-3.5 font-body text-sm font-300 leading-relaxed text-oj-ink/70 line-clamp-3">
                    {post.excerpt}
                  </p>
                ) : null}
              </div>
              <div className="mt-8 flex items-center justify-between border-t border-oj-forest/10 pt-5">
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-oj-forest font-display text-xs text-oj-sand">
                    {post.author.name.charAt(0)}
                  </div>
                  <span className="font-body text-xs text-oj-ink/60">By {post.author.name}</span>
                </div>
                <Link
                  href={`/journal/${post.slug}`}
                  className="font-body text-xs font-600 uppercase tracking-[0.1em] text-oj-gold"
                >
                  Read →
                </Link>
              </div>
            </article>
          </Reveal>
        ))}
      </div>

      <Pagination page={pageNum} pageCount={pageCount} searchParams={params} />
    </div>
  );
}
