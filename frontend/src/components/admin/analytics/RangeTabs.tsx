import Link from "next/link";

const RANGES = [7, 30, 90, 365] as const;

/** Day-range picker shared by every split Analytics page — links to the same
 *  route with a `?days=` query so each page stays a plain server component. */
export function RangeTabs({ basePath, days }: { basePath: string; days: number }) {
  return (
    <div className="flex gap-2">
      {RANGES.map((r) => (
        <Link
          key={r}
          href={`${basePath}?days=${r}`}
          className="border px-4 py-2.5 font-body text-[11px] font-600 uppercase tracking-[0.16em]"
          style={
            r === days
              ? { borderColor: "#1F3B2E", background: "#1F3B2E", color: "#F6F1E7" }
              : { borderColor: "#1F3B2E30", color: "#1F3B2E" }
          }
        >
          {r === 365 ? "12mo" : `${r}d`}
        </Link>
      ))}
    </div>
  );
}

export function parseDays(value: string | undefined): number {
  const n = Number(value);
  return (RANGES as readonly number[]).includes(n) ? n : 30;
}
