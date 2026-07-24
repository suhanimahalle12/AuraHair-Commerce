import Link from "next/link";
import { connectDb } from "@backend/lib/db";
import { formatPaise } from "@/lib/money";
import { getAnalytics } from "@/lib/admin/analytics";
import { getSessionUser } from "@/lib/auth/session";
import { OrderModel, ProductModel, UserModel, AuditLogModel } from "@backend/models";
import { ExportReportButton } from "@/components/admin/ExportReportButton";

export const dynamic = "force-dynamic";

/**
 * Admin dashboard styled 1:1 after the reference (OJAS Admin.dc.html):
 * KPI cards with trend pills, 12-week revenue bars, a source-style breakdown
 * widget, recent orders, low-stock alerts and quick actions. Every number is
 * aggregated live — the reference's mock "traffic sources" widget is rendered
 * with real top-product revenue shares instead (no analytics tracking exists,
 * and we never fabricate data).
 */

const LOW_STOCK_THRESHOLD = 10;
const RANGES = [30, 60, 90] as const;
/** One aggregate window that covers every widget: 90d KPIs + prior 90d = 180. */
const FETCH_DAYS = 180;

const STATUS_TONES: Record<string, { color: string; bg: string }> = {
  delivered: { color: "#6E7B3D", bg: "rgba(110,123,61,0.12)" },
  paid: { color: "#6E7B3D", bg: "rgba(110,123,61,0.12)" },
  processing: { color: "#B0894F", bg: "rgba(176,137,79,0.14)" },
  shipped: { color: "#3E6B8A", bg: "rgba(62,107,138,0.12)" },
  pending_payment: { color: "#a8574a", bg: "rgba(168,87,74,0.1)" },
};
const NEUTRAL_TONE = { color: "var(--a-dim)", bg: "var(--a-track)" };

const BREAKDOWN_COLORS = ["var(--a-bar)", "#6E7B3D", "#C6A667", "#8FA396"];

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={`rounded-[14px] border border-[var(--a-line)] bg-[var(--a-card)] transition-colors duration-300 ${className}`}
    >
      {children}
    </div>
  );
}

function TrendPill({ delta }: { delta: number | null }) {
  if (delta === null) return null;
  const up = delta >= 0;
  return (
    <span
      className="rounded-full px-2 py-[3px] font-body text-[11px] font-700"
      style={{
        color: up ? "#6E7B3D" : "#a8574a",
        background: up ? "rgba(110,123,61,0.12)" : "rgba(168,87,74,0.1)",
      }}
    >
      {up ? "+" : "−"}
      {Math.abs(delta).toFixed(1)}%
    </span>
  );
}

function StatusPill({ status }: { status: string }) {
  const tone = STATUS_TONES[status] ?? NEUTRAL_TONE;
  return (
    <span
      className="rounded-full px-2.5 py-1 font-body text-[11px] font-600 capitalize"
      style={{ color: tone.color, background: tone.bg }}
    >
      {status.replace(/_/g, " ")}
    </span>
  );
}

function pctDelta(current: number, prior: number): number | null {
  if (prior === 0) return null;
  return ((current - prior) / prior) * 100;
}

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>;
}) {
  const params = await searchParams;
  const range = (RANGES as readonly number[]).includes(Number(params.range))
    ? Number(params.range)
    : 30;

  await connectDb();
  const cutoff = new Date(Date.now() - range * 24 * 60 * 60 * 1000);
  const [sessionUser, analytics, recentOrders, products, newCustomers, recentAudits] =
    await Promise.all([
      getSessionUser(),
      getAnalytics(FETCH_DAYS),
      OrderModel.find({})
        .sort({ createdAt: -1 })
        .limit(5)
        .select("orderNumber email status amounts.totalPaise createdAt")
        .lean(),
      ProductModel.find({ deletedAt: null }).select("name variants").lean(),
      UserModel.countDocuments({ role: "client", createdAt: { $gte: cutoff } }),
      AuditLogModel.find({}).sort({ createdAt: -1 }).limit(5).lean(),
    ]);

  /* ── KPI windows: last `range` days vs the preceding `range` days ──────── */
  const days = analytics.revenueByDay; // FETCH_DAYS entries, oldest → newest
  const win = days.slice(-range);
  const prior = days.slice(-(range * 2), -range);
  const sum = (rows: typeof days, key: "revenuePaise" | "orders") =>
    rows.reduce((t, d) => t + d[key], 0);

  const revenue = sum(win, "revenuePaise");
  const orders = sum(win, "orders");
  const aov = orders > 0 ? Math.round(revenue / orders) : 0;
  const priorRevenue = sum(prior, "revenuePaise");
  const priorOrders = sum(prior, "orders");
  const priorAov = priorOrders > 0 ? Math.round(priorRevenue / priorOrders) : 0;

  const kpis = [
    {
      label: "Revenue",
      value: formatPaise(revenue),
      sub: `Last ${range} days`,
      delta: pctDelta(revenue, priorRevenue),
    },
    {
      label: "Orders",
      value: orders.toLocaleString("en-IN"),
      sub: `Last ${range} days`,
      delta: pctDelta(orders, priorOrders),
    },
    {
      label: "Avg. order value",
      value: formatPaise(aov),
      sub: "Per settled order",
      delta: pctDelta(aov, priorAov),
    },
    {
      label: "Customers",
      value: analytics.totals.customersTotal.toLocaleString("en-IN"),
      sub: `+${newCustomers} new in ${range}d`,
      delta: pctDelta(newCustomers, Math.max(analytics.totals.customersTotal - newCustomers, 0)),
    },
  ];

  /* ── 12-week revenue bars (last 84 days, weekly buckets) ───────────────── */
  const last84 = days.slice(-84);
  const weeks = Array.from({ length: 12 }, (_, i) => {
    const bucket = last84.slice(i * 7, i * 7 + 7);
    return {
      label: `W${i + 1}`,
      revenuePaise: sum(bucket, "revenuePaise"),
      orders: sum(bucket, "orders"),
    };
  });
  const maxWeek = Math.max(...weeks.map((w) => w.revenuePaise), 1);
  const revenue12w = sum(last84, "revenuePaise");
  const prior84 = days.slice(-168, -84);
  const delta12w = pctDelta(revenue12w, sum(prior84, "revenuePaise"));

  /* ── Revenue share by product (reference's "sources" widget, real data) ── */
  const topFour = analytics.topProducts.slice(0, 4);
  const topFourTotal = topFour.reduce((t, p) => t + p.revenuePaise, 0);
  const breakdown = topFour.map((p, i) => ({
    name: p.name,
    pct: topFourTotal > 0 ? Math.round((p.revenuePaise / topFourTotal) * 100) : 0,
    color: BREAKDOWN_COLORS[i % BREAKDOWN_COLORS.length],
  }));

  /* ── Low stock ─────────────────────────────────────────────────────────── */
  const lowStock = products
    .flatMap((p) =>
      p.variants
        .filter((v) => v.stockOnHand - v.stockReserved < LOW_STOCK_THRESHOLD)
        .map((v) => ({ name: `${p.name} · ${v.label}`, sku: v.sku, sellable: v.stockOnHand - v.stockReserved })),
    )
    .sort((a, b) => a.sellable - b.sellable)
    .slice(0, 5);

  const firstName = (sessionUser?.name ?? "there").split(" ")[0];
  const hour = new Date().getHours();
  const daypart = hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening";

  const quickActions = [
    { label: "+ New product", href: "/admin/products" },
    { label: "Fulfil orders", href: "/admin/orders" },
    { label: "New discount", href: "/admin/coupons" },
    { label: "Edit homepage", href: "/admin/cms/homepage" },
  ];

  return (
    <div className="flex flex-col pb-10">
      {/* ── Topline: greeting + range filter + export ─────────────────────── */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <p className="font-body text-sm text-[var(--a-dim)]">
          Good {daypart}, {firstName}. Here is today’s atelier.
        </p>
        <div className="flex gap-2">
          <details className="relative">
            <summary className="cursor-pointer list-none rounded-lg border border-[var(--a-line)] bg-[var(--a-card)] px-4 py-[9px] font-body text-xs font-600 text-[var(--a-text)] [&::-webkit-details-marker]:hidden">
              Last {range} days ▾
            </summary>
            <div className="absolute right-0 z-20 mt-1 w-36 overflow-hidden rounded-lg border border-[var(--a-line)] bg-[var(--a-card)] shadow-lg">
              {RANGES.map((r) => (
                <Link
                  key={r}
                  href={`/admin?range=${r}`}
                  className="block px-4 py-2.5 font-body text-xs font-600 text-[var(--a-text)] hover:bg-[var(--a-hover)]"
                  style={r === range ? { color: "var(--a-gold)" } : undefined}
                >
                  Last {r} days
                </Link>
              ))}
            </div>
          </details>
          <ExportReportButton
            report={{
              rangeDays: range,
              kpis: kpis.map((k) => ({ label: k.label, value: k.value })),
              weekly: weeks.map((w) => ({
                label: w.label,
                revenueRupees: w.revenuePaise / 100,
                orders: w.orders,
              })),
              topProducts: analytics.topProducts.map((p) => ({
                name: p.name,
                unitsSold: p.unitsSold,
                revenueRupees: p.revenuePaise / 100,
              })),
            }}
          />
        </div>
      </div>

      {/* ── KPI cards ─────────────────────────────────────────────────────── */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((k) => (
          <Card key={k.label} className="p-[22px]">
            <div className="flex items-center justify-between">
              <span className="font-body text-xs tracking-[0.02em] text-[var(--a-dim)]">{k.label}</span>
              <TrendPill delta={k.delta} />
            </div>
            <p className="mt-3 font-display text-[38px] font-500 leading-none text-[var(--a-text)]">
              {k.value}
            </p>
            <p className="mt-1 font-body text-[11px] text-[var(--a-dim)]">{k.sub}</p>
          </Card>
        ))}
      </div>

      {/* ── Revenue chart + product breakdown ─────────────────────────────── */}
      <div className="mt-4 grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <Card className="p-6">
          <div className="mb-2 flex items-start justify-between">
            <div>
              <h2 className="font-display text-[22px] font-500 text-[var(--a-text)]">Revenue</h2>
              <p className="font-body text-xs text-[var(--a-dim)]">Settled · last 12 weeks</p>
            </div>
            <div className="text-right">
              <p className="font-display text-[28px] font-500 leading-none text-[var(--a-text)]">
                {formatPaise(revenue12w)}
              </p>
              {delta12w !== null ? (
                <p
                  className="mt-1 font-body text-[11px] font-600"
                  style={{ color: delta12w >= 0 ? "#6E7B3D" : "#a8574a" }}
                >
                  {delta12w >= 0 ? "▲" : "▼"} {Math.abs(delta12w).toFixed(1)}% vs prior
                </p>
              ) : null}
            </div>
          </div>
          <div className="mt-5 flex h-[200px] items-end gap-[clamp(4px,1vw,12px)] pt-2.5">
            {weeks.map((w, i) => (
              <div key={w.label} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                <div
                  title={`${w.label}: ${formatPaise(w.revenuePaise)} · ${w.orders} orders`}
                  className="w-full max-w-[26px] rounded-t-[6px] rounded-b-[3px] transition-[height] duration-500 ease-oj-reveal"
                  style={{
                    height: `${Math.max((w.revenuePaise / maxWeek) * 100, 2)}%`,
                    background: i === weeks.length - 1 ? "var(--a-accent)" : "var(--a-bar)",
                  }}
                />
                <span className="font-body text-[9px] text-[var(--a-dim)]">{w.label}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="mb-[18px] font-display text-[22px] font-500 text-[var(--a-text)]">
            Revenue by ritual
          </h2>
          {breakdown.length === 0 ? (
            <p className="py-8 text-center font-body text-sm text-[var(--a-dim)]">No settled orders yet.</p>
          ) : (
            breakdown.map((row) => (
              <div key={row.name} className="mb-4">
                <div className="mb-1.5 flex justify-between font-body text-[12.5px]">
                  <span className="font-500 text-[var(--a-text)]">{row.name}</span>
                  <span className="text-[var(--a-dim)]">{row.pct}%</span>
                </div>
                <div className="h-[7px] overflow-hidden rounded-md bg-[var(--a-track)]">
                  <div
                    className="h-full rounded-md"
                    style={{ width: `${row.pct}%`, background: row.color }}
                  />
                </div>
              </div>
            ))
          )}
        </Card>
      </div>

      {/* ── Recent orders + side widgets ──────────────────────────────────── */}
      <div className="mt-4 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Card className="overflow-hidden p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-[22px] font-500 text-[var(--a-text)]">Recent orders</h2>
            <Link href="/admin/orders" className="font-body text-xs font-600 text-[var(--a-gold)]">
              View all →
            </Link>
          </div>
          {recentOrders.length === 0 ? (
            <p className="py-8 text-center font-body text-sm text-[var(--a-dim)]">No orders yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[440px] border-collapse font-body text-[13px]">
                <thead>
                  <tr className="text-left text-[11px] uppercase tracking-[0.06em] text-[var(--a-dim)]">
                    <th className="pb-3 pr-2 font-600">Order</th>
                    <th className="p-2 font-600">Customer</th>
                    <th className="p-2 font-600">Total</th>
                    <th className="p-2 font-600">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.map((o) => (
                    <tr key={o.orderNumber} className="border-t border-[var(--a-line)]">
                      <td className="py-3 pr-2 font-600">
                        <Link href={`/admin/orders/${o.orderNumber}`} className="text-[var(--a-text)] hover:text-[var(--a-gold)]">
                          {o.orderNumber}
                        </Link>
                      </td>
                      <td className="p-2 text-[var(--a-dim)]">{o.email}</td>
                      <td className="p-2 text-[var(--a-text)]">{formatPaise(o.amounts.totalPaise)}</td>
                      <td className="p-2">
                        <StatusPill status={o.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <div className="flex flex-col gap-4">
          <Card className="p-[22px]">
            <h2 className="mb-3.5 font-display text-[20px] font-500 text-[var(--a-text)]">
              Low stock alerts
            </h2>
            {lowStock.length === 0 ? (
              <p className="py-4 font-body text-sm text-[var(--a-dim)]">All stocks healthy.</p>
            ) : (
              lowStock.map((row) => (
                <div
                  key={row.sku}
                  className="flex items-center justify-between border-t border-[var(--a-line)] py-[9px]"
                >
                  <span className="font-body text-[13px] text-[var(--a-text)]">{row.name}</span>
                  <span
                    className="font-body text-xs font-700"
                    style={{ color: row.sellable < 5 ? "#a8574a" : "#B0894F" }}
                  >
                    {row.sellable} left
                  </span>
                </div>
              ))
            )}
          </Card>

          <Card className="p-[22px]">
            <h2 className="mb-3.5 font-display text-[20px] font-500 text-[var(--a-text)]">
              Quick actions
            </h2>
            <div className="grid grid-cols-2 gap-2">
              {quickActions.map((a) => (
                <Link
                  key={a.href}
                  href={a.href}
                  className="rounded-lg border border-[var(--a-line)] bg-[var(--a-bg)] p-3 text-center font-body text-xs font-600 text-[var(--a-text)] transition-colors hover:border-[var(--a-gold)]"
                >
                  {a.label}
                </Link>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {/* ── Atelier activity (audit feed — kept from the previous dashboard) ─ */}
      <Card className="mt-4 p-6">
        <div className="mb-4">
          <h2 className="font-display text-[22px] font-500 text-[var(--a-text)]">Atelier activity</h2>
          <p className="font-body text-xs text-[var(--a-dim)]">Live feed of admin actions</p>
        </div>
        {recentAudits.length === 0 ? (
          <p className="py-4 font-body text-sm text-[var(--a-dim)]">No recent activity recorded.</p>
        ) : (
          recentAudits.map((log) => (
            <div
              key={String(log._id)}
              className="flex items-start justify-between gap-4 border-t border-[var(--a-line)] py-3"
            >
              <div>
                <p className="font-body text-[13px] font-600 text-[var(--a-text)]">
                  {log.action.replace(/-/g, " ").replace(/\./g, ": ")}
                </p>
                <p className="mt-0.5 font-body text-[11px] text-[var(--a-dim)]">
                  By {log.actorEmail || "System"} on {log.entityType}
                  {log.entityId ? ` (${log.entityId})` : ""}
                </p>
              </div>
              <span className="whitespace-nowrap font-body text-[11px] text-[var(--a-dim)]">
                {new Date(log.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
              </span>
            </div>
          ))
        )}
      </Card>
    </div>
  );
}
