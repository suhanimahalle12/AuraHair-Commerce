import Link from "next/link";
import { connectDb } from "@backend/lib/db";
import { ContactSubmissionModel, NewsletterSubscriberModel, OrderModel, ProductModel, QAThreadModel, ReviewModel } from "@backend/models";

export const dynamic = "force-dynamic";

const LOW_STOCK_THRESHOLD = 10;

interface Notification {
  severity: "urgent" | "attention" | "info";
  title: string;
  description: string;
  href: string;
}

/**
 * Support → System Notifications: computed live from real signals across the
 * store (no separate notifications collection — every item here is a query
 * result, refreshed on load, same "never fabricate data" rule as the
 * dashboard's low-stock and badge counts).
 */
export default async function NotificationsAdminPage() {
  await connectDb();
  const cutoff7d = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [products, ordersNeedingFulfilment, pendingReviews, pendingQa, unreadContact, newSubscribers] = await Promise.all([
    ProductModel.find({ deletedAt: null }).select("name variants").lean(),
    OrderModel.countDocuments({ status: { $in: ["paid", "processing"] } }),
    ReviewModel.countDocuments({ status: "pending" }),
    QAThreadModel.countDocuments({ status: "pending" }),
    ContactSubmissionModel.countDocuments({ status: "new" }),
    NewsletterSubscriberModel.countDocuments({ createdAt: { $gte: cutoff7d }, unsubscribedAt: null }),
  ]);

  const lowStock = products.flatMap((p) =>
    p.variants
      .filter((v) => v.stockOnHand - v.stockReserved < LOW_STOCK_THRESHOLD)
      .map((v) => ({ name: `${p.name} · ${v.label}`, sellable: v.stockOnHand - v.stockReserved })),
  );

  const notifications: Notification[] = [];

  if (lowStock.length > 0) {
    notifications.push({
      severity: lowStock.some((r) => r.sellable < 5) ? "urgent" : "attention",
      title: `${lowStock.length} variant${lowStock.length === 1 ? "" : "s"} low on stock`,
      description: lowStock.slice(0, 3).map((r) => `${r.name} (${r.sellable} left)`).join(", ") + (lowStock.length > 3 ? "…" : ""),
      href: "/admin/inventory",
    });
  }
  if (ordersNeedingFulfilment > 0) {
    notifications.push({
      severity: "attention",
      title: `${ordersNeedingFulfilment} order${ordersNeedingFulfilment === 1 ? "" : "s"} awaiting fulfilment`,
      description: "Paid or processing orders that haven't shipped yet.",
      href: "/admin/orders",
    });
  }
  if (pendingReviews > 0) {
    notifications.push({
      severity: "info",
      title: `${pendingReviews} review${pendingReviews === 1 ? "" : "s"} awaiting moderation`,
      description: "New customer reviews not yet approved or rejected.",
      href: "/admin/reviews?tab=reviews",
    });
  }
  if (pendingQa > 0) {
    notifications.push({
      severity: "info",
      title: `${pendingQa} question${pendingQa === 1 ? "" : "s"} unanswered`,
      description: "Product Q&A submissions waiting on a reply.",
      href: "/admin/reviews?tab=qa",
    });
  }
  if (unreadContact > 0) {
    notifications.push({
      severity: "attention",
      title: `${unreadContact} unread contact message${unreadContact === 1 ? "" : "s"}`,
      description: "Storefront contact-form submissions not yet opened.",
      href: "/admin/contact",
    });
  }
  if (newSubscribers > 0) {
    notifications.push({
      severity: "info",
      title: `+${newSubscribers} newsletter signup${newSubscribers === 1 ? "" : "s"} this week`,
      description: "New subscribers in the last 7 days.",
      href: "/admin/newsletter",
    });
  }

  const toneClass: Record<Notification["severity"], string> = {
    urgent: "border-red-900/30 bg-red-50/60",
    attention: "border-oj-gold/40 bg-oj-gold/5",
    info: "border-oj-forest/15 bg-white/40",
  };
  const dotClass: Record<Notification["severity"], string> = {
    urgent: "bg-red-800",
    attention: "bg-oj-gold",
    info: "bg-oj-forest/50",
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-3xl font-500 text-oj-forest">System notifications</h1>
        <p className="mt-1 font-body text-sm font-300 text-oj-ink/70">
          Live signals worth a look — nothing here is stored, it&apos;s recomputed on every visit.
        </p>
      </div>

      {notifications.length === 0 ? (
        <p className="py-10 text-center font-body text-sm text-oj-ink/75">All clear — nothing needs attention.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {notifications.map((n) => (
            <Link
              key={n.title}
              href={n.href}
              className={`flex items-start gap-3 border px-5 py-4 transition-colors hover:border-oj-gold ${toneClass[n.severity]}`}
            >
              <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${dotClass[n.severity]}`} aria-hidden="true" />
              <span>
                <span className="block font-body text-sm font-600 text-oj-forest">{n.title}</span>
                <span className="mt-0.5 block font-body text-xs text-oj-ink/70">{n.description}</span>
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
