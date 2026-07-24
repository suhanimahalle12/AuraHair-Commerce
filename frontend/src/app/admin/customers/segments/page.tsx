import Link from "next/link";
import { connectDb } from "@backend/lib/db";
import { UserModel } from "@backend/models";

export const dynamic = "force-dynamic";

/**
 * Customers → Segments. There's no separate Segment collection — `segments`
 * is a tag array on User (CLAUDE.md §4 "segment tags"), already filterable
 * on the Customers list (?segment=). This rolls that up into distinct tags
 * with counts so the owner has somewhere to start from.
 */
export default async function CustomerSegmentsAdminPage() {
  await connectDb();
  const rows = await UserModel.aggregate<{ _id: string; count: number }>([
    { $match: { role: "client", segments: { $exists: true, $ne: [] } } },
    { $unwind: "$segments" },
    { $group: { _id: "$segments", count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-3xl font-500 text-oj-forest">Segments</h1>
        <p className="mt-1 max-w-xl font-body text-sm font-300 text-oj-ink/70">
          Every customer segment tag in use. Tag customers from their detail page; each tag doubles
          as a live filter on the customer list.
        </p>
      </div>

      <div className="flex flex-col divide-y divide-oj-forest/10 border border-oj-forest/15 bg-white/60">
        {rows.map((r) => (
          <Link
            key={r._id}
            href={`/admin/customers?segment=${encodeURIComponent(r._id)}`}
            className="flex items-center justify-between px-4 py-3 hover:bg-oj-gold/5"
          >
            <span className="font-body text-sm font-600 text-oj-forest">{r._id}</span>
            <span className="font-body text-xs text-oj-ink/60">
              {r.count} customer{r.count === 1 ? "" : "s"}
            </span>
          </Link>
        ))}
        {rows.length === 0 ? (
          <p className="px-4 py-8 text-center font-body text-sm text-oj-ink/60">
            No customers are tagged with a segment yet.
          </p>
        ) : null}
      </div>
    </div>
  );
}
