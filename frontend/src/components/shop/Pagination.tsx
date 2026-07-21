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
    <nav aria-label="Pagination" className="mt-14 flex items-center justify-center gap-2">
      {page > 1 ? (
        <Link
          href={hrefFor(page - 1)}
          className="px-3 py-2 font-body text-[11px] font-600 uppercase tracking-[0.18em] text-oj-forest hover:text-oj-gold"
        >
          ← Prev
        </Link>
      ) : null}
      {pages.map((p) =>
        p === page ? (
          <span
            key={p}
            aria-current="page"
            className="border border-oj-gold px-3.5 py-2 font-body text-xs font-600 text-oj-gold"
          >
            {p}
          </span>
        ) : (
          <Link
            key={p}
            href={hrefFor(p)}
            className="border border-transparent px-3.5 py-2 font-body text-xs text-oj-ink/70 transition-colors hover:text-oj-gold"
          >
            {p}
          </Link>
        ),
      )}
      {page < pageCount ? (
        <Link
          href={hrefFor(page + 1)}
          className="px-3 py-2 font-body text-[11px] font-600 uppercase tracking-[0.18em] text-oj-forest hover:text-oj-gold"
        >
          Next →
        </Link>
      ) : null}
    </nav>
  );
}
