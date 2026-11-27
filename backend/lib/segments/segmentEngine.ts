import { Types } from "mongoose";
import { connectDb } from "@backend/lib/db";
import {
  CartModel,
  GiftCardModel,
  NewsletterSubscriberModel,
  OrderModel,
  SegmentModel,
  UserModel,
  type Segment,
} from "@backend/models";

export const DEFAULT_SEGMENTS: Partial<Segment>[] = [
  {
    name: "VIP Customer",
    slug: "vip-customer",
    description: "High lifetime spend customers (₹5,000+ total spend or 5+ orders).",
    type: "automated",
    status: "active",
    color: "#C6A667",
    rules: { minSpendRupees: 5000, minOrders: 5 },
  },
  {
    name: "New Customer",
    slug: "new-customer",
    description: "Customers who have placed 0 settled orders.",
    type: "automated",
    status: "active",
    color: "#6E7B3D",
    rules: { maxOrders: 0 },
  },
  {
    name: "Returning Customer",
    slug: "returning-customer",
    description: "Customers with 1 to 4 settled orders.",
    type: "automated",
    status: "active",
    color: "#4A6B5D",
    rules: { minOrders: 1, maxOrders: 4 },
  },
  {
    name: "Loyal Customer",
    slug: "loyal-customer",
    description: "Customers who have placed 3+ settled orders.",
    type: "automated",
    status: "active",
    color: "#2E4034",
    rules: { minOrders: 3 },
  },
  {
    name: "Hair Fall",
    slug: "hair-fall",
    description: "Customers interested in or purchasing Hair Fall solutions.",
    type: "automated",
    status: "active",
    color: "#8FA396",
    rules: { hairConcerns: ["hair-fall", "hair fall", "hairfall", "hair loss"] },
  },
  {
    name: "Dry Hair",
    slug: "dry-hair",
    description: "Customers seeking dry hair nourishment and hydration.",
    type: "automated",
    status: "active",
    color: "#9C7E54",
    rules: { hairConcerns: ["dry-hair", "dry hair", "dryness"] },
  },
  {
    name: "Dandruff",
    slug: "dandruff",
    description: "Customers looking for anti-dandruff and scalp care.",
    type: "automated",
    status: "active",
    color: "#5B7065",
    rules: { hairConcerns: ["dandruff", "scalp care"] },
  },
  {
    name: "Newsletter Subscriber",
    slug: "newsletter-subscriber",
    description: "Subscribers opted in to marketing communications.",
    type: "automated",
    status: "active",
    color: "#3B5249",
    rules: { hasNewsletter: true },
  },
  {
    name: "Gift Card Customer",
    slug: "gift-card-customer",
    description: "Customers who bought or redeemed an OJAS gift card.",
    type: "automated",
    status: "active",
    color: "#B58A44",
    rules: { hasGiftCard: true },
  },
  {
    name: "Cart Abandonment",
    slug: "cart-abandonment",
    description: "Customers with uncompleted cart items.",
    type: "automated",
    status: "active",
    color: "#A8534C",
    rules: { hasAbandonedCart: true },
  },
  {
    name: "Gold Member",
    slug: "gold-member",
    description: "Manually assigned tier for premium gold status.",
    type: "manual",
    status: "active",
    color: "#D4AF37",
    rules: {},
  },
];

export async function ensureDefaultSegments(): Promise<void> {
  await connectDb();
  for (const seg of DEFAULT_SEGMENTS) {
    const existing = await SegmentModel.findOne({ slug: seg.slug });
    if (!existing) {
      await SegmentModel.create(seg);
    }
  }
}

const SETTLED_STATUSES = ["paid", "processing", "shipped", "delivered"];

export async function evaluateUserSegments(userId: string | Types.ObjectId): Promise<string[]> {
  await connectDb();
  const user = await UserModel.findById(userId);
  if (!user || user.role !== "client") return [];

  await ensureDefaultSegments();
  const allSegments = await SegmentModel.find({ status: "active" }).lean();
  const autoSegments = allSegments.filter((s) => s.type === "automated");
  const manualSegmentSlugs = new Set(
    allSegments.filter((s) => s.type === "manual").flatMap((s) => [s.slug, s.name, s.slug.toLowerCase(), s.name.toLowerCase()])
  );

  // Fetch customer context metrics
  const [orders, newsletter, giftCards, cart] = await Promise.all([
    OrderModel.find({ user: user._id, status: { $in: SETTLED_STATUSES } })
      .select("amounts.totalPaise items.product")
      .lean(),
    NewsletterSubscriberModel.findOne({ email: user.email.toLowerCase(), active: true }).lean(),
    GiftCardModel.findOne({
      $or: [{ purchasedBy: user._id }, { redeemedBy: user._id }, { recipientEmail: user.email.toLowerCase() }],
    }).lean(),
    CartModel.findOne({ user: user._id }).lean(),
  ]);

  const settledOrderCount = orders.length;
  const ltvPaise = orders.reduce((sum, o) => sum + (o.amounts?.totalPaise ?? 0), 0);
  const ltvRupees = ltvPaise / 100;
  const purchasedProductIds = orders.flatMap((o) => (o.items ?? []).map((i) => String(i.product)));
  const isNewsletterSubscribed = Boolean(user.marketingOptIn || newsletter);
  const hasGiftCardActivity = Boolean(giftCards);
  const hasAbandonedCartItems = Boolean(cart && cart.items && cart.items.length > 0);

  const existingTags = user.segments ?? [];
  const currentHairConcerns = existingTags.map((t) => t.toLowerCase());

  const matchedAutomatedSlugs: string[] = [];

  for (const seg of autoSegments) {
    const rules = seg.rules ?? {};
    let matches = true;

    if (rules.minOrders !== undefined && settledOrderCount < rules.minOrders) matches = false;
    if (rules.maxOrders !== undefined && settledOrderCount > rules.maxOrders) matches = false;
    if (rules.minSpendRupees !== undefined && ltvRupees < rules.minSpendRupees) matches = false;
    if (rules.maxSpendRupees !== undefined && ltvRupees > rules.maxSpendRupees) matches = false;

    if (rules.hasNewsletter !== undefined && isNewsletterSubscribed !== rules.hasNewsletter) matches = false;
    if (rules.hasGiftCard !== undefined && hasGiftCardActivity !== rules.hasGiftCard) matches = false;
    if (rules.hasAbandonedCart !== undefined && hasAbandonedCartItems !== rules.hasAbandonedCart) matches = false;

    if (rules.hairConcerns && rules.hairConcerns.length > 0) {
      const concernMatch = rules.hairConcerns.some((c) =>
        currentHairConcerns.some((hc) => hc.includes(c.toLowerCase()) || c.toLowerCase().includes(hc))
      );
      if (!concernMatch) matches = false;
    }

    if (rules.purchasedProductIds && rules.purchasedProductIds.length > 0) {
      const productMatch = rules.purchasedProductIds.some((pid) => purchasedProductIds.includes(pid));
      if (!productMatch) matches = false;
    }

    if (matches) {
      matchedAutomatedSlugs.push(seg.slug);
      matchedAutomatedSlugs.push(seg.name);
    }
  }

  // Preserve manual segments and custom tags previously assigned to user
  const manualAssignedTags = existingTags.filter((tag) => {
    const lower = tag.toLowerCase();
    // Keep tag if it's not managed by an active automated segment
    const isAutoTag = autoSegments.some(
      (auto) => auto.slug.toLowerCase() === lower || auto.name.toLowerCase() === lower
    );
    return !isAutoTag;
  });

  const finalSegments = Array.from(new Set([...manualAssignedTags, ...matchedAutomatedSlugs]));
  user.set({ segments: finalSegments });
  await user.save();

  return finalSegments;
}

export async function syncAllCustomerSegments(): Promise<void> {
  await connectDb();
  await ensureDefaultSegments();

  const clients = await UserModel.find({ role: "client" }).select("_id").lean();
  for (const client of clients) {
    await evaluateUserSegments(client._id);
  }

  // Recalculate customerCounts for all segments
  const segments = await SegmentModel.find().lean();
  for (const seg of segments) {
    const count = await UserModel.countDocuments({
      role: "client",
      segments: { $in: [seg.slug, seg.name, seg.slug.toLowerCase(), seg.name.toLowerCase()] },
    });
    await SegmentModel.updateOne({ _id: seg._id }, { $set: { customerCount: count } });
  }
}
