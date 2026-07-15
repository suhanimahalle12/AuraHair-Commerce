import type { Metadata } from "next";
import Link from "next/link";
import { getJournalPage } from "@/lib/catalog";
import { Reveal } from "@/components/ui/Reveal";
import { PageHero } from "@/components/layout/PageHero";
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

  return (
    <div className="mx-auto max-w-5xl px-6 py-14">
      <PageHero
        eyebrow="The journal"
        title="Letters from the atelier"
        intro="Craft notes, ingredient science and seasonal rituals — written slowly, claimed honestly."
      />
      <div className="flex flex-col gap-8">
        {posts.map((post, i) => (
          <Reveal key={post.slug} delay={i * 0.06}>
            <article className="border border-oj-forest/15 bg-white/40 p-10">
              <p className="font-body text-[11px] font-600 uppercase tracking-[0.22em] text-oj-gold">
                {post.publishedAt
                  ? new Date(post.publishedAt).toLocaleDateString("en-IN", { dateStyle: "long" })
                  : ""}
                {post.tags[0] ? ` · ${post.tags[0]}` : ""}
              </p>
              <Link href={`/journal/${post.slug}`}>
                <h2 className="mt-3 font-display text-3xl font-500 leading-snug text-oj-forest transition-colors hover:text-oj-gold">
                  {post.title}
                </h2>
              </Link>
              {post.excerpt ? (
                <p className="mt-3 max-w-2xl font-body text-sm font-300 leading-relaxed text-oj-ink/70">
                  {post.excerpt}
                </p>
              ) : null}
              <p className="mt-4 font-body text-xs text-oj-ink/75">By {post.author.name}</p>
            </article>
          </Reveal>
        ))}
      </div>
      <Pagination page={pageNum} pageCount={pageCount} searchParams={params} />
    </div>
  );
}
