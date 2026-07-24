import { connectDb } from "@backend/lib/db";
import { OrderModel, ReviewModel, UserModel } from "@backend/models";

/**
 * Admin analytics (CLAUDE.md §4) — every number is aggregated live from
 * orders/users/reviews. Nothing is mocked; an empty store reports zeros.
 */

const SETTLED = ["paid", "processing", "shipped", "delivered"];

export interface AnalyticsSummary {
  rangeDays: number;
  totals: {
    revenuePaise: number;
    orders: number;
    aovPaise: number;
    customersTotal: number;
    newCustomers: number;
  };
  revenueByDay: { date: string; revenuePaise: number; orders: number }[];
  topProducts: { name: string; unitsSold: number; revenuePaise: number }[];
  couponReport: { code: string; uses: number; discountPaise: number; revenuePaise: number }[];
  ratingDistribution: { rating: number; count: number }[];
  statusBreakdown: { status: string; count: number }[];
}

export async function getAnalytics(rangeDays = 30): Promise<AnalyticsSummary> {
  await connectDb();
  const cutoff = new Date(Date.now() - rangeDays * 24 * 60 * 60 * 1000);
  const settledInRange = { status: { $in: SETTLED }, createdAt: { $gte: cutoff } };

  const [revenueAgg, revenueByDay, customersTotal, newCustomers, topProducts, couponReport, ratings, statuses] =
    await Promise.all([
      OrderModel.aggregate<{ _id: null; revenue: number; orders: number }>([
        { $match: settledInRange },
        { $group: { _id: null, revenue: { $sum: "$amounts.totalPaise" }, orders: { $sum: 1 } } },
      ]),
      OrderModel.aggregate<{ _id: string; revenue: number; orders: number }>([
        { $match: settledInRange },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
            revenue: { $sum: "$amounts.totalPaise" },
            orders: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      // Customer accounts use role "client" (backend/models/User.ts USER_ROLES);
      // "customer" matched nothing and reported 0 customers forever.
      UserModel.countDocuments({ role: "client" }),
      UserModel.countDocuments({ role: "client", createdAt: { $gte: cutoff } }),
      OrderModel.aggregate<{ _id: string; units: number; revenue: number }>([
        { $match: { status: { $in: SETTLED } } },
        { $unwind: "$items" },
        {
          $group: {
            _id: "$items.productName",
            units: { $sum: "$items.quantity" },
            revenue: { $sum: "$items.lineTotalPaise" },
          },
        },
        { $sort: { revenue: -1 } },
        { $limit: 8 },
      ]),
      OrderModel.aggregate<{ _id: string; uses: number; discount: number; revenue: number }>([
        { $match: { status: { $in: SETTLED }, couponCode: { $exists: true, $ne: null } } },
        {
          $group: {
            _id: "$couponCode",
            uses: { $sum: 1 },
            discount: { $sum: "$amounts.discountPaise" },
            revenue: { $sum: "$amounts.totalPaise" },
          },
        },
        { $sort: { revenue: -1 } },
        { $limit: 20 },
      ]),
      ReviewModel.aggregate<{ _id: number; count: number }>([
        { $match: { status: { $in: ["approved", "featured"] } } },
        { $group: { _id: "$rating", count: { $sum: 1 } } },
        { $sort: { _id: -1 } },
      ]),
      OrderModel.aggregate<{ _id: string; count: number }>([
        { $group: { _id: "$status", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
    ]);

  const revenuePaise = revenueAgg[0]?.revenue ?? 0;
  const orders = revenueAgg[0]?.orders ?? 0;

  // Fill missing days so the trend chart has a continuous axis.
  const byDay = new Map(revenueByDay.map((d) => [d._id, d]));
  const days: AnalyticsSummary["revenueByDay"] = [];
  for (let i = rangeDays - 1; i >= 0; i--) {
    const date = new Date(Date.now() - i * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const hit = byDay.get(date);
    days.push({ date, revenuePaise: hit?.revenue ?? 0, orders: hit?.orders ?? 0 });
  }

  return {
    rangeDays,
    totals: {
      revenuePaise,
      orders,
      aovPaise: orders > 0 ? Math.round(revenuePaise / orders) : 0,
      customersTotal,
      newCustomers,
    },
    revenueByDay: days,
    topProducts: topProducts.map((p) => ({ name: p._id, unitsSold: p.units, revenuePaise: p.revenue })),
    couponReport: couponReport.map((c) => ({
      code: c._id,
      uses: c.uses,
      discountPaise: c.discount,
      revenuePaise: c.revenue,
    })),
    ratingDistribution: ratings.map((r) => ({ rating: r._id, count: r.count })),
    statusBreakdown: statuses.map((s) => ({ status: s._id, count: s.count })),
  };
}
