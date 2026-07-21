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
    <div className="mx-auto max-w-7xl px-6 py-14">
      {/* Header */}
      <header className="mb-10 text-center">
        <p className="font-body text-[11px] font-600 uppercase tracking-[0.24em] text-oj-gold-text mb-3">
          Search
        </p>
        <h1 className="font-display font-500 leading-none text-oj-forest text-[clamp(34px,5vw,56px)]">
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
        <div className="mt-14 flex flex-col gap-14">
          <p aria-live="polite" className="text-center font-body text-xs text-oj-ink/60">
            {results.total === 0
              ? `Nothing found for “${results.query}”. Try an ingredient, a concern, or a format.`
              : `${results.total} results for “${results.query}”`}
          </p>

          {/* Product/Rituals results */}
          {results.products.length > 0 ? (
            <section aria-labelledby="search-products">
              <h2 id="search-products" className="mb-8 font-display text-[26px] font-500 text-oj-forest">
                Rituals
              </h2>
              <div className="grid grid-cols-2 gap-x-6 gap-y-12 lg:grid-cols-4">
                {results.products.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            </section>
          ) : null}

          {/* Concerns and Ingredients pills */}
          {results.concerns.length > 0 || results.ingredients.length > 0 ? (
            <section aria-label="Concerns and ingredients" className="flex flex-wrap gap-2.5">
              {results.concerns.map((c) => (
                <Link
                  key={c.slug}
                  href={`/concerns/${c.slug}`}
                  className="rounded-full border border-oj-forest/20 px-5 py-2.5 font-body text-xs font-500 text-oj-forest transition-colors hover:border-oj-gold hover:text-oj-gold"
                >
                  Concern · {c.title}
                </Link>
              ))}
              {results.ingredients.map((i) => (
                <Link
                  key={i.slug}
                  href={`/ingredients/${i.slug}`}
                  className="rounded-full border border-oj-forest/20 px-5 py-2.5 font-body text-xs font-500 text-oj-forest transition-colors hover:border-oj-gold hover:text-oj-gold"
                >
                  Ingredient · {i.name}
                </Link>
              ))}
            </section>
          ) : null}

          {/* Blog posts results */}
          {results.posts.length > 0 ? (
            <section aria-labelledby="search-posts">
              <h2 id="search-posts" className="mb-6 font-display text-[26px] font-500 text-oj-forest">
                From the journal
              </h2>
              <ul className="grid gap-5 sm:grid-cols-2">
                {results.posts.map((p) => (
                  <li key={p.slug}>
                    <Link
                      href={`/journal/${p.slug}`}
                      className="group block border border-oj-forest/12 rounded-2xl bg-[#FBF8F1] p-6 transition-colors hover:border-oj-gold"
                    >
                      <span className="font-display text-lg font-500 text-oj-forest transition-colors group-hover:text-oj-gold">
                        {p.title}
                      </span>
                      {p.excerpt ? (
                        <p className="mt-2 font-body text-xs font-300 leading-relaxed text-oj-ink/60 line-clamp-2">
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
              <h2 id="search-faqs" className="mb-6 font-display text-[26px] font-500 text-oj-forest">
                From the FAQ
              </h2>
              <dl className="flex max-w-3xl flex-col gap-6">
                {results.faqs.map((f) => (
                  <div key={f.question} className="border-b border-oj-forest/10 pb-6">
                    <dt className="font-body text-sm font-600 text-oj-forest">{f.question}</dt>
                    <dd className="mt-2 font-body text-sm font-300 leading-relaxed text-oj-ink/70">
                      {f.answer}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ) : null}
        </div>
      ) : (
        <p className="mt-14 text-center font-body text-sm font-300 text-oj-ink/50">
          Try “amla”, “hair fall”, or “monsoon”.
        </p>
      )}
    </div>
  );
}
