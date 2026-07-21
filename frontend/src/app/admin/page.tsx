import Link from "next/link";
import { connectDb } from "@backend/lib/db";
import { formatPaise } from "@/lib/money";
import { getAnalytics } from "@/lib/admin/analytics";
import { OrderModel, ProductModel, ReviewModel, AuditLogModel } from "@backend/models";
import { DashboardTrend } from "@/components/admin/DashboardTrend";

export const dynamic = "force-dynamic";

const LOW_STOCK_THRESHOLD = 10;

export default async function AdminDashboardPage() {
  await connectDb();
  
  const [analytics, recentOrders, products, pendingReviews, recentAudits] = await Promise.all([
    getAnalytics(30),
    OrderModel.find({}).sort({ createdAt: -1 }).limit(6).select("orderNumber email status amounts.totalPaise createdAt").lean(),
    ProductModel.find({ deletedAt: null }).select("name variants").lean(),
    ReviewModel.countDocuments({ status: "pending" }),
    AuditLogModel.find({}).sort({ createdAt: -1 }).limit(5).lean(),
  ]);

  const lowStock = products.flatMap((p) =>
    p.variants
      .filter((v) => v.stockOnHand - v.stockReserved < LOW_STOCK_THRESHOLD)
      .map((v) => ({ name: p.name, sku: v.sku, sellable: v.stockOnHand - v.stockReserved })),
  );

  const stats = [
    { label: "Revenue (30d)", value: formatPaise(analytics.totals.revenuePaise), desc: "Settled orders value" },
    { label: "Orders (30d)", value: String(analytics.totals.orders), desc: "Volume processed" },
    { label: "Average order", value: formatPaise(analytics.totals.aovPaise), desc: "LTV average transaction" },
    { label: "Customers", value: String(analytics.totals.customersTotal), desc: "Registered accounts" },
    { label: "Pending Reviews", value: String(pendingReviews), desc: "Awaiting moderation" },
  ];

  return (
    <div className="flex flex-col gap-8 pb-12">
      {/* Header & System Status */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-4xl font-500 text-oj-forest">Atelier Dashboard</h1>
          <p className="mt-1 font-body text-sm font-300 text-oj-ink/70">A quiet, premium overview of OJAS operations.</p>
        </div>
        
        {/* System Health / Status Widget */}
        <div className="flex items-center gap-3 border border-oj-forest/15 bg-white/40 px-4 py-2.5 backdrop-blur-[2px]">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500"></span>
          </span>
          <span className="font-body text-xs font-600 uppercase tracking-widest text-oj-forest">
            Database Connected
          </span>
          <span className="h-3 w-px bg-oj-forest/15"></span>
          <span className="font-body text-[10px] text-oj-ink/60">
            System Live
          </span>
        </div>
      </div>

      {/* Quick Action Navigation Panels */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Catalog & Products", desc: "Manage variants, images & pricing", href: "/admin/products", action: "Add new product" },
          { label: "Inventory Levels", desc: "Stock logs & adjustments", href: "/admin/inventory", action: "Adjust stock" },
          { label: "Customer Reviews", desc: "QA moderation & approvals", href: "/admin/reviews", action: `View pending (${pendingReviews})` },
          { label: "SEO Control Center", desc: "Meta details & crawl controls", href: "/admin/seo", action: "Open Control Center" }
        ].map((action, i) => (
          <div key={i} className="flex flex-col justify-between border border-oj-forest/15 bg-white/30 p-5 transition-all duration-300 hover:border-oj-gold hover:shadow-sm">
            <div>
              <h3 className="font-display text-lg text-oj-forest font-500">{action.label}</h3>
              <p className="mt-1 font-body text-xs text-oj-ink/65 leading-relaxed">{action.desc}</p>
            </div>
            <Link 
              href={action.href} 
              className="mt-4 font-body text-[11px] font-600 uppercase tracking-wider text-oj-gold hover:text-oj-forest transition-colors inline-block"
            >
              {action.action} &rarr;
            </Link>
          </div>
        ))}
      </div>

      {/* Statistics Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {stats.map((s) => (
          <div 
            key={s.label} 
            className="border border-oj-forest/10 bg-oj-cream/45 p-6 transition-all duration-300 hover:border-oj-gold hover:bg-oj-cream"
          >
            <p className="font-body text-[9px] font-700 uppercase tracking-[0.25em] text-oj-forest/80">{s.label}</p>
            <p className="mt-2 font-display text-2xl font-500 text-oj-forest">{s.value}</p>
            <p className="mt-1 font-body text-[10px] text-oj-ink/60">{s.desc}</p>
          </div>
        ))}
      </div>

      {/* Main Content Sections */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Sales Trend Chart */}
        <section aria-label="Sales trend" className="border border-oj-forest/15 bg-white/40 p-6 lg:col-span-2">
          <div className="mb-6 flex items-center justify-between">
            <h2 className="font-display text-xl font-500 text-oj-forest">Sales Performance</h2>
            <span className="font-body text-[10px] uppercase tracking-wider text-oj-ink/60">30-day revenue trend</span>
          </div>
          <DashboardTrend
            data={analytics.revenueByDay.map((d) => ({ date: d.date.slice(5), revenue: d.revenuePaise / 100 }))}
          />
        </section>

        {/* Low Stock Alerts */}
        <section aria-label="Low stock" className="border border-oj-forest/15 bg-white/40 p-6">
          <div className="mb-4">
            <h2 className="font-display text-xl font-500 text-oj-forest">Inventory Alerts</h2>
            <p className="mt-0.5 font-body text-xs text-oj-ink/60">Healthy threshold is {LOW_STOCK_THRESHOLD} items</p>
          </div>
          {lowStock.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <span className="text-xl">🌿</span>
              <p className="mt-2 font-body text-sm text-oj-forest font-600">All stocks healthy</p>
            </div>
          ) : (
            <div className="flex flex-col justify-between h-[210px] overflow-y-auto">
              <ul className="flex flex-col gap-2">
                {lowStock.map((row) => (
                  <li key={row.sku} className="flex items-center justify-between border-b border-oj-forest/10 pb-2 last:border-0">
                    <span className="font-body text-xs text-oj-ink/85">
                      {row.name} <span className="block text-[10px] font-300 text-oj-ink/60">{row.sku}</span>
                    </span>
                    <span className="font-body text-xs font-700 text-red-900 bg-red-50 px-2 py-0.5 rounded">{row.sellable} left</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <Link href="/admin/inventory" className="mt-4 block text-center border border-oj-forest/15 py-2 font-body text-[11px] font-600 uppercase tracking-[0.16em] text-oj-forest hover:bg-oj-forest hover:text-oj-sand transition-all">
            Manage Inventory
          </Link>
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Orders */}
        <section aria-label="Recent orders" className="border border-oj-forest/15 bg-white/40 p-6">
          <div className="mb-6 flex items-center justify-between">
            <h2 className="font-display text-xl font-500 text-oj-forest">Recent Orders</h2>
            <Link href="/admin/orders" className="font-body text-[10px] uppercase tracking-wider text-oj-gold hover:text-oj-forest transition-colors">
              View all &rarr;
            </Link>
          </div>
          {recentOrders.length === 0 ? (
            <p className="font-body text-sm text-oj-ink/75 py-8 text-center">No orders recorded yet.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {recentOrders.map((o) => (
                <li key={o.orderNumber} className="flex items-center justify-between border-b border-oj-forest/10 pb-3 last:border-0">
                  <div className="flex flex-col">
                    <Link href={`/admin/orders/${o.orderNumber}`} className="font-body text-sm font-600 text-oj-forest hover:text-oj-gold">
                      {o.orderNumber}
                    </Link>
                    <span className="font-body text-[11px] text-oj-ink/60 mt-0.5">{o.email}</span>
                  </div>
                  <div className="text-right flex items-center gap-4">
                    <span className="font-body text-[10px] font-600 uppercase tracking-wider text-oj-gold bg-oj-cream px-2 py-0.5 rounded">
                      {o.status.replace("_", " ")}
                    </span>
                    <span className="font-body text-sm font-500 text-oj-forest">{formatPaise(o.amounts.totalPaise)}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Recent Activity / Audit Log */}
        <section aria-label="Recent activity" className="border border-oj-forest/15 bg-white/40 p-6">
          <div className="mb-6">
            <h2 className="font-display text-xl font-500 text-oj-forest">Atelier Activity</h2>
            <p className="mt-0.5 font-body text-xs text-oj-ink/60">Live feed of admin actions</p>
          </div>
          {recentAudits.length === 0 ? (
            <p className="font-body text-sm text-oj-ink/75 py-8 text-center">No recent activities recorded.</p>
          ) : (
            <ul className="flex flex-col gap-3.5">
              {recentAudits.map((log) => (
                <li key={String(log._id)} className="flex items-start justify-between gap-4 border-b border-oj-forest/10 pb-3.5 last:border-0">
                  <div className="flex flex-col">
                    <span className="font-body text-xs font-600 text-oj-forest">
                      {log.action.replace("-", " ").replace(".", ": ")}
                    </span>
                    <span className="font-body text-[11px] text-oj-ink/60 mt-0.5">
                      By {log.actorEmail || "System"} on {log.entityType} ({log.entityId || "N/A"})
                    </span>
                  </div>
                  <span className="font-body text-[10px] text-oj-ink/50 whitespace-nowrap">
                    {new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
