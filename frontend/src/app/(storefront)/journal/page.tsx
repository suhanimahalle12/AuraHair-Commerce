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
    <div className="mx-auto max-w-7xl px-6 sm:px-8 lg:px-12 py-[clamp(56px,8vw,112px)]">
      {/* ── Header ────────────────────────────────────────────────────── */}
      <header className="mb-[clamp(48px,7vw,88px)] text-center">
        <p className="oj-eyebrow mb-5">
          The Journal
        </p>
        <h1 className="font-display font-400 leading-[0.98] tracking-[-0.01em] text-oj-forest text-[clamp(42px,6vw,80px)]">
          Letters from the atelier
        </h1>
        <p className="mt-6 mx-auto max-w-[480px] font-body text-[15px] font-300 leading-[1.85] text-oj-ink/75">
          Craft notes, ingredient science and seasonal rituals — written slowly, claimed honestly.
        </p>
      </header>

      {/* ── Featured Post (Only on page 1) ──────────────────────────────── */}
      {featured && pageNum === 1 ? (
        <Reveal className="mb-[clamp(48px,7vw,88px)]">
          <article className="group grid items-center gap-10 rounded-[2px] border border-oj-taupe/40 bg-white p-5 sm:p-8 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16 lg:p-10">
            {/* Featured image placeholder/accent container */}
            <div
              className="relative aspect-[16/10] overflow-hidden rounded-[2px] bg-gradient-to-br from-[#EFE7DA] to-[#D3C5B0] lg:aspect-[4/5]"
            >
              <div
                aria-hidden="true"
                className="absolute inset-0"
                style={{
                  background:
                    "radial-gradient(circle at 40% 35%, rgba(252,250,246,0.5), transparent 60%)",
                }}
              />
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="font-display text-[72px] italic tracking-[0.12em] text-oj-forest/15 select-none transition-transform duration-700 ease-[cubic-bezier(.16,.84,.44,1)] group-hover:scale-[1.04]">
                  OJAS
                </span>
              </div>
            </div>

            {/* Featured details */}
            <div className="flex flex-col gap-5 lg:pr-6">
              <p className="font-body text-[10.5px] font-600 uppercase tracking-[0.3em] text-oj-gold-text">
                Featured Letter ·{" "}
                {featured.publishedAt
                  ? new Date(featured.publishedAt).toLocaleDateString("en-IN", { dateStyle: "long" })
                  : ""}
              </p>
              <Link href={`/journal/${featured.slug}`}>
                <h2 className="font-display text-[clamp(30px,4vw,52px)] font-400 leading-[1.08] text-oj-forest transition-colors duration-500 hover:text-oj-gold-text">
                  {featured.title}
                </h2>
              </Link>
              {featured.excerpt ? (
                <p className="font-body text-[15px] font-300 leading-[1.85] text-oj-ink/75">
                  {featured.excerpt}
                </p>
              ) : null}
              <div className="mt-3 flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-oj-sand font-display text-base text-oj-forest">
                  {featured.author.name.charAt(0)}
                </div>
                <span className="font-body text-[12px] font-500 tracking-[0.04em] text-oj-muted">
                  By {featured.author.name}
                </span>
              </div>
              <div className="mt-4">
                <Link
                  href={`/journal/${featured.slug}`}
                  className="oj-wipe inline-block rounded-[2px] border border-oj-forest bg-oj-forest px-8 py-4 font-body text-[11px] font-600 uppercase tracking-[0.28em] text-oj-cream"
                >
                  Read letter
                </Link>
              </div>
            </div>
          </article>
        </Reveal>
      ) : null}

      {/* ── Remaining Posts Grid ────────────────────────────────────────── */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7">
        {(pageNum === 1 ? remaining : posts).map((post, i) => (
          <Reveal key={post.slug} delay={i * 0.06}>
            <article className="oj-lift group flex h-full flex-col justify-between rounded-[2px] border border-oj-taupe/40 bg-white p-8 transition-colors duration-500 hover:border-oj-gold/60">
              <div>
                <p className="font-body text-[10px] font-600 uppercase tracking-[0.26em] text-oj-gold-text">
                  {post.publishedAt
                    ? new Date(post.publishedAt).toLocaleDateString("en-IN", { dateStyle: "long" })
                    : ""}
                  {post.tags[0] ? ` · ${post.tags[0]}` : ""}
                </p>
                <Link href={`/journal/${post.slug}`}>
                  <h2 className="mt-5 font-display text-[27px] font-400 leading-[1.2] text-oj-forest transition-colors duration-500 hover:text-oj-gold-text">
                    {post.title}
                  </h2>
                </Link>
                {post.excerpt ? (
                  <p className="mt-4 font-body text-[14px] font-300 leading-[1.8] text-oj-ink/75 line-clamp-3">
                    {post.excerpt}
                  </p>
                ) : null}
              </div>
              <div className="mt-10 flex items-center justify-between border-t border-oj-taupe/30 pt-5">
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-oj-sand font-display text-sm text-oj-forest">
                    {post.author.name.charAt(0)}
                  </div>
                  <span className="font-body text-[12px] text-oj-muted">By {post.author.name}</span>
                </div>
                <Link
                  href={`/journal/${post.slug}`}
                  className="font-body text-[10.5px] font-600 uppercase tracking-[0.24em] text-oj-gold-text transition-colors duration-300 hover:text-oj-forest"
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
