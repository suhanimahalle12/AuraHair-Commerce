import Link from "next/link";

export const dynamic = "force-dynamic";

/**
 * Products → Categories. There is no separate Category collection (CLAUDE.md
 * §5 merges categorisation into Collections/Concerns) — this page orients
 * admins to where product grouping actually lives rather than duplicating it.
 */
export default function ProductCategoriesAdminPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-3xl font-500 text-oj-forest">Categories</h1>
        <p className="mt-1 max-w-xl font-body text-sm font-300 text-oj-ink/70">
          OJAS groups products by Collection and by Hair Concern rather than a separate category
          tree — manage those from here.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Link
          href="/admin/cms/collections"
          className="border border-oj-forest/15 bg-white/60 p-5 transition-colors hover:border-oj-gold"
        >
          <h2 className="font-display text-xl font-500 text-oj-forest">Collections</h2>
          <p className="mt-1.5 font-body text-sm font-300 text-oj-ink/70">
            Merchandising groupings (e.g. Best Sellers, Gifting) that products are assigned to.
          </p>
        </Link>
        <Link
          href="/admin/cms/concerns"
          className="border border-oj-forest/15 bg-white/60 p-5 transition-colors hover:border-oj-gold"
        >
          <h2 className="font-display text-xl font-500 text-oj-forest">Hair Concerns</h2>
          <p className="mt-1.5 font-body text-sm font-300 text-oj-ink/70">
            Hair fall, dandruff, greying, dryness, thinning — curated product sets per concern.
          </p>
        </Link>
      </div>
    </div>
  );
}
