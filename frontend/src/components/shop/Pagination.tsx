import Link from "next/link";

/** Server-rendered pagination preserving all active filters. */
export function Pagination({
  page,
  pageCount,
  searchParams,
}: {
  page: number;
  pageCount: number;
  searchParams: Record<string, string | string[] | undefined>;
}) {
  if (pageCount <= 1) return null;

  function hrefFor(target: number): string {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(searchParams)) {
      const v = Array.isArray(value) ? value[0] : value;
      if (v && key !== "page") params.set(key, v);
    }
    if (target > 1) params.set("page", String(target));
    const qs = params.toString();
    return `/shop${qs ? `?${qs}` : ""}`;
  }

  const pages = Array.from({ length: pageCount }, (_, i) => i + 1);

  return (
    <nav aria-label="Pagination" className="mt-20 flex items-center justify-center gap-1.5 border-t border-oj-taupe/40 pt-10">
      {page > 1 ? (
        <Link
          href={hrefFor(page - 1)}
          className="px-4 py-2 font-body text-[10.5px] font-600 uppercase tracking-[0.26em] text-oj-forest transition-colors duration-300 hover:text-oj-gold-text"
        >
          ← Prev
        </Link>
      ) : null}
      {pages.map((p) =>
        p === page ? (
          <span
            key={p}
            aria-current="page"
            className="flex h-10 min-w-10 items-center justify-center rounded-full bg-oj-forest px-3 font-body text-[12px] font-600 text-oj-cream"
          >
            {p}
          </span>
        ) : (
          <Link
            key={p}
            href={hrefFor(p)}
            className="flex h-10 min-w-10 items-center justify-center rounded-full border border-transparent px-3 font-body text-[12px] text-oj-ink/75 transition-colors duration-300 hover:border-oj-taupe/60 hover:text-oj-forest"
          >
            {p}
          </Link>
        ),
      )}
      {page < pageCount ? (
        <Link
          href={hrefFor(page + 1)}
          className="px-4 py-2 font-body text-[10.5px] font-600 uppercase tracking-[0.26em] text-oj-forest transition-colors duration-300 hover:text-oj-gold-text"
        >
          Next →
        </Link>
      ) : null}
    </nav>
  );
}
