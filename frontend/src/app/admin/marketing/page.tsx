import Link from "next/link";
import { connectDb } from "@backend/lib/db";
import { AnnouncementModel, CouponModel, NewsletterSubscriberModel } from "@backend/models";
import { getAnalytics } from "@/lib/admin/analytics";
import { formatPaise } from "@/lib/money";
import { StatusChip } from "@/components/admin/kit";

export const dynamic = "force-dynamic";

/**
 * Growth → Marketing: a read-only overview pulling together the real signals
 * that already live in Coupons, Announcements and Newsletter — no separate
 * "marketing" data model, since discounting/announcements/newsletter are
 * each already the source of truth in their own module (CLAUDE.md §0.6:
 * one source of truth, never duplicate state).
 */
export default async function MarketingAdminPage() {
  await connectDb();
  const now = new Date();
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const [analytics, activeCoupons, _allCouponsCount, activeAnnouncements, subscriberTotal, newSubscribers, unsubscribed] =
    await Promise.all([
      getAnalytics(90),
      CouponModel.find({ active: true }).sort({ timesRedeemed: -1 }).select("code type percentBps amountPaise timesRedeemed endsAt").lean(),
      CouponModel.countDocuments({}),
      AnnouncementModel.find({ active: true }).sort({ order: 1 }).select("message href startsAt endsAt").lean(),
      NewsletterSubscriberModel.countDocuments({ unsubscribedAt: null }),
      NewsletterSubscriberModel.countDocuments({ unsubscribedAt: null, createdAt: { $gte: thirtyDaysAgo } }),
      NewsletterSubscriberModel.countDocuments({ unsubscribedAt: { $ne: null } }),
    ]);

  const couponRevenueByCode = new Map(analytics.couponReport.map((c) => [c.code, c]));

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="font-display text-3xl font-500 text-oj-forest">Marketing</h1>
        <p className="mt-1 font-body text-sm font-300 text-oj-ink/70">
          Live overview of active promotions and list growth. Manage the underlying content in Coupons,
          Announcements or Newsletter Subscribers.
        </p>
      </div>

      <div className="grid gap-px overflow-hidden border border-oj-forest/15 bg-oj-forest/10 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Active coupons", value: String(activeCoupons.length) },
          { label: "Active announcements", value: String(activeAnnouncements.length) },
          { label: "Newsletter subscribers", value: subscriberTotal.toLocaleString("en-IN") },
          { label: "New subscribers (30d)", value: `+${newSubscribers}` },
        ].map((s) => (
          <div key={s.label} className="bg-oj-cream p-6 text-center">
            <p className="font-body text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">{s.label}</p>
            <p className="mt-1.5 font-display text-2xl text-oj-forest">{s.value}</p>
          </div>
        ))}
      </div>

      <section className="border border-oj-forest/15 bg-white/40 p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-xl font-500 text-oj-forest">Active coupons — 90-day performance</h2>
          <Link href="/admin/coupons" className="font-body text-xs font-600 text-oj-gold">
            Manage coupons →
          </Link>
        </div>
        {activeCoupons.length === 0 ? (
          <p className="font-body text-sm text-oj-ink/75">No active coupons right now.</p>
        ) : (
          <table className="w-full min-w-[600px] text-left">
            <thead>
              <tr className="border-b border-oj-forest/15">
                {["Code", "Type", "Redeemed", "Orders (90d)", "Discount given (90d)", "Expires"].map((h) => (
                  <th key={h} className="px-3 py-2.5 font-body text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {activeCoupons.map((c) => {
                const perf = couponRevenueByCode.get(c.code);
                return (
                  <tr key={c.code} className="border-b border-oj-forest/10 last:border-0">
                    <td className="px-3 py-2.5 font-body text-sm font-600 text-oj-forest">{c.code}</td>
                    <td className="px-3 py-2.5 font-body text-xs text-oj-ink/75">
                      {c.type === "percent" ? `${(c.percentBps ?? 0) / 100}%` : c.type === "flat" ? formatPaise(c.amountPaise ?? 0) : "Free shipping"}
                    </td>
                    <td className="px-3 py-2.5 font-body text-sm">{c.timesRedeemed}</td>
                    <td className="px-3 py-2.5 font-body text-sm">{perf?.uses ?? 0}</td>
                    <td className="px-3 py-2.5 font-body text-sm text-oj-gold">{perf ? `− ${formatPaise(perf.discountPaise)}` : "—"}</td>
                    <td className="px-3 py-2.5 font-body text-xs text-oj-ink/70">
                      {c.endsAt ? new Date(c.endsAt).toLocaleDateString("en-IN", { dateStyle: "medium" }) : "No end date"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="border border-oj-forest/15 bg-white/40 p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-xl font-500 text-oj-forest">Announcement bar</h2>
            <Link href="/admin/cms/announcements" className="font-body text-xs font-600 text-oj-gold">
              Manage →
            </Link>
          </div>
          {activeAnnouncements.length === 0 ? (
            <p className="font-body text-sm text-oj-ink/75">No active announcements.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {activeAnnouncements.map((a) => (
                <li key={String(a._id)} className="border-b border-oj-forest/10 pb-2 font-body text-sm text-oj-ink/85 last:border-0">
                  {a.message}
                  {a.endsAt && a.endsAt < now ? (
                    <span className="ml-2"><StatusChip value="pending" /></span>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="border border-oj-forest/15 bg-white/40 p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-xl font-500 text-oj-forest">Newsletter list</h2>
            <Link href="/admin/newsletter" className="font-body text-xs font-600 text-oj-gold">
              View subscribers →
            </Link>
          </div>
          <ul className="flex flex-col gap-2 font-body text-sm">
            <li className="flex items-center justify-between border-b border-oj-forest/10 pb-2">
              <span className="text-oj-ink/70">Active subscribers</span>
              <span className="font-600 text-oj-forest">{subscriberTotal.toLocaleString("en-IN")}</span>
            </li>
            <li className="flex items-center justify-between border-b border-oj-forest/10 pb-2">
              <span className="text-oj-ink/70">New in last 30 days</span>
              <span className="font-600 text-oj-forest">+{newSubscribers}</span>
            </li>
            <li className="flex items-center justify-between pb-2">
              <span className="text-oj-ink/70">Unsubscribed (all time)</span>
              <span className="font-600 text-oj-ink/60">{unsubscribed}</span>
            </li>
          </ul>
        </section>
      </div>
    </div>
  );
}
