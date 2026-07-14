import { connectDb } from "@/lib/db";
import { ProductModel } from "@/models/Product";
import { UserModel } from "@/models/User";
import { OrderModel } from "@/models/Order";
import { BlogPostModel } from "@/models/BlogPost";

export const dynamic = "force-dynamic";

/**
 * Phase 1 dashboard: live counts prove admin ↔ database wiring.
 * Revenue snapshots, low-stock alerts and trend charts land in Phase 5.
 */
export default async function AdminDashboardPage() {
  await connectDb();
  const [products, customers, orders, posts] = await Promise.all([
    ProductModel.countDocuments({ deletedAt: null }),
    UserModel.countDocuments({ role: "customer" }),
    OrderModel.countDocuments({}),
    BlogPostModel.countDocuments({ deletedAt: null }),
  ]);

  const stats = [
    { label: "Products", value: products },
    { label: "Customers", value: customers },
    { label: "Orders", value: orders },
    { label: "Journal posts", value: posts },
  ];

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="font-display text-3xl font-500 text-oj-forest">Dashboard</h1>
        <p className="mt-1 font-body text-sm font-300 text-oj-ink/70">
          A quiet overview of the atelier.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="border border-oj-forest/15 bg-white/40 p-6">
            <p className="font-body text-[11px] font-600 uppercase tracking-[0.22em] text-oj-forest/60">
              {s.label}
            </p>
            <p className="mt-2 font-display text-4xl font-500 text-oj-forest">{s.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
