import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getSystemPageSeo } from "@/lib/catalog";
import { searchStore } from "@/lib/search";
import { seoToMetadata } from "@/lib/seo";
import { SearchBox } from "@/components/search/SearchBox";
import { ProductCard } from "@/components/product/ProductCard";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getSystemPageSeo("search");
  return seoToMetadata(seo, {
    title: "Search | OJAS",
    description: "Search rituals, ingredients and journal articles.",
    path: "/search",
  });
}

type SearchParams = Record<string, string | string[] | undefined>;

export default async function SearchPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const q = (Array.isArray(params.q) ? params.q[0] : params.q) ?? "";
  const results = await searchStore(q);

  return (
    <div className="mx-auto max-w-7xl px-6 sm:px-8 lg:px-12 pb-[clamp(72px,10vw,128px)] pt-[clamp(56px,8vw,104px)]">
      {/* Header */}
      <header className="mb-12 text-center">
        <p className="mb-5 font-body text-[10.5px] font-600 uppercase tracking-[0.34em] text-oj-gold-text">
          Search
        </p>
        <h1 className="font-display font-400 leading-none tracking-[-0.01em] text-oj-forest text-[clamp(38px,5.5vw,64px)]">
          What is your hair asking for?
        </h1>
      </header>

      {/* Styled search container */}
      <div className="mx-auto max-w-xl">
        <Suspense>
          <SearchBox initialQuery={q} />
        </Suspense>
      </div>

      {q.trim().length >= 2 ? (
        <div className="mt-16 flex flex-col gap-20">
          <p aria-live="polite" className="text-center font-body text-[11px] uppercase tracking-[0.22em] text-oj-muted">
            {results.total === 0
              ? `Nothing found for “${results.query}”. Try an ingredient, a concern, or a format.`
              : `${results.total} results for “${results.query}”`}
          </p>

          {/* Product/Rituals results */}
          {results.products.length > 0 ? (
            <section aria-labelledby="search-products">
              <h2 id="search-products" className="mb-10 border-b border-oj-taupe/40 pb-4 font-display text-[30px] font-400 text-oj-forest">
                Rituals
              </h2>
              <div className="grid grid-cols-2 gap-x-4 gap-y-14 sm:gap-x-6 lg:grid-cols-4 lg:gap-x-8">
                {results.products.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            </section>
          ) : null}

          {/* Concerns and Ingredients pills */}
          {results.concerns.length > 0 || results.ingredients.length > 0 ? (
            <section aria-label="Concerns and ingredients" className="flex flex-wrap justify-center gap-2.5">
              {results.concerns.map((c) => (
                <Link
                  key={c.slug}
                  href={`/concerns/${c.slug}`}
                  className="rounded-full border border-oj-taupe/50 bg-white/70 px-5 py-2.5 font-body text-[10.5px] font-600 uppercase tracking-[0.2em] text-oj-forest transition-colors duration-500 hover:border-oj-forest hover:bg-oj-forest hover:text-oj-cream"
                >
                  Concern · {c.title}
                </Link>
              ))}
              {results.ingredients.map((i) => (
                <Link
                  key={i.slug}
                  href={`/ingredients/${i.slug}`}
                  className="rounded-full border border-oj-taupe/50 bg-white/70 px-5 py-2.5 font-body text-[10.5px] font-600 uppercase tracking-[0.2em] text-oj-forest transition-colors duration-500 hover:border-oj-forest hover:bg-oj-forest hover:text-oj-cream"
                >
                  Ingredient · {i.name}
                </Link>
              ))}
            </section>
          ) : null}

          {/* Blog posts results */}
          {results.posts.length > 0 ? (
            <section aria-labelledby="search-posts">
              <h2 id="search-posts" className="mb-8 border-b border-oj-taupe/40 pb-4 font-display text-[30px] font-400 text-oj-forest">
                From the journal
              </h2>
              <ul className="grid gap-6 sm:grid-cols-2">
                {results.posts.map((p) => (
                  <li key={p.slug}>
                    <Link
                      href={`/journal/${p.slug}`}
                      className="oj-lift group block rounded-[2px] border border-oj-taupe/40 bg-white p-7 transition-colors duration-500 hover:border-oj-gold"
                    >
                      <span className="font-display text-[21px] font-400 text-oj-forest transition-colors duration-300 group-hover:text-oj-gold-text">
                        {p.title}
                      </span>
                      {p.excerpt ? (
                        <p className="mt-3 font-body text-[13px] font-300 leading-[1.75] text-oj-muted line-clamp-2">
                          {p.excerpt}
                        </p>
                      ) : null}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {/* FAQs results */}
          {results.faqs.length > 0 ? (
            <section aria-labelledby="search-faqs">
              <h2 id="search-faqs" className="mb-8 border-b border-oj-taupe/40 pb-4 font-display text-[30px] font-400 text-oj-forest">
                From the FAQ
              </h2>
              <dl className="flex max-w-3xl flex-col gap-6">
                {results.faqs.map((f) => (
                  <div key={f.question} className="border-b border-oj-taupe/30 pb-6">
                    <dt className="font-display text-[19px] font-500 text-oj-forest">{f.question}</dt>
                    <dd className="mt-2.5 font-body text-[14px] font-300 leading-[1.8] text-oj-ink/75">
                      {f.answer}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ) : null}
        </div>
      ) : (
        <p className="mt-16 text-center font-body text-sm font-300 text-oj-muted">
          Try “amla”, “hair fall”, or “monsoon”.
        </p>
      )}
    </div>
  );
}
