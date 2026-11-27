import { NextResponse } from "next/server";
import { connectDb } from "@backend/lib/db";
import { jsonError, parseBody, withErrorHandling } from "@/lib/api";
import { requireAdminApi } from "@/lib/admin/apiGuard";
import { PolicyPageModel, slugify } from "@backend/models";
import { z } from "zod";

export const dynamic = "force-dynamic";

const DEFAULT_PAGES = [
  {
    title: "Privacy Policy",
    slug: "privacy",
    content:
      "<h2>What we collect</h2><p>We collect what running your account and orders requires: your name, email, delivery addresses, order history and — if you opt in — your ritual quiz answers. Payment card details never touch our servers; they are handled entirely by our payment providers (Razorpay/Stripe), who are PCI-DSS compliant.</p><h2>How we use it</h2><p>To fulfil orders, provide tracking, operate your rewards balance, and — only with your explicit opt-in — send occasional editorial email. We do not sell, rent or trade personal data with anyone, full stop.</p><h2>Cookies</h2><p>We use strictly-necessary cookies for sign-in and cart persistence, and privacy-respecting analytics that do not follow you across the web.</p><h2>Your rights</h2><p>Email care@ojas.in to export or permanently delete your data; both complete within 30 days.</p>",
    status: "published",
  },
  {
    title: "Terms of Service",
    slug: "terms",
    content:
      "<h2>The agreement</h2><p>Purchasing from ojas.in forms a contract governed by Indian law, under the jurisdiction of the courts of Bengaluru, Karnataka.</p><h2>Product claims</h2><p>Our products are cosmetic, not medicinal. Statements on this site describe traditional use and available research honestly, and are not a substitute for medical advice. Persistent scalp conditions deserve a dermatologist.</p><h2>Pricing & availability</h2><p>Prices include GST and may change without notice; the price at your moment of order is the one honoured. Small-batch production means occasional waitlists — we will never oversell stock we don't hold.</p><h2>Accounts</h2><p>You are responsible for your account credentials. We may suspend accounts engaged in fraud or resale abuse.</p>",
    status: "published",
  },
  {
    title: "Refund Policy",
    slug: "refund",
    content:
      "<h2>When refunds apply</h2><p>Full refunds are issued for: unopened returns within 15 days, opened returns within 30 days where a formula disagreed with you, orders lost in transit, and items arriving damaged (photograph within 48 hours of delivery).</p><h2>How refunds are paid</h2><p>Refunds return to your original payment method within 5–7 business days of our receiving the return. Cash-on-delivery orders are refunded to your bank account or as store credit, your choice.</p><h2>What we don't refund</h2><p>Return shipping for change-of-mind returns, and products past half-used regardless of window.</p>",
    status: "published",
  },
  {
    title: "Returns Policy",
    slug: "returns",
    content:
      "<h2>Starting a return</h2><p>Sign in, open the order, and choose 'Request return' — or email care@ojas.in with your order number. We arrange doorstep pickup in most pin codes; elsewhere we share a prepaid label.</p><h2>Conditions</h2><p>Unopened: 15 days, original seal intact. Opened: 30 days if the formula disagreed with your scalp or hair — we ask a sentence about what went wrong, purely to improve the formulas.</p><h2>Exchanges</h2><p>We exchange freely for a different size or formula within the same windows; the price difference is charged or refunded as applicable.</p>",
    status: "published",
  },
  {
    title: "Shipping Policy",
    slug: "shipping",
    content:
      "<h2>Where and how fast</h2><p>We ship across India. Standard: 2–4 business days to metros, 4–7 elsewhere, ₹150 (free above ₹3,000). Express: next business day to major metros for orders before 2 pm IST, ₹350.</p><h2>Dispatch</h2><p>Orders placed before 2 pm IST dispatch the same business day from our Bengaluru atelier. You receive tracking by email the moment the courier scans the parcel.</p><h2>Packaging</h2><p>Bottles travel in moulded recycled-paper cradles — no plastic fill. If anything arrives damaged, photograph it within 48 hours and we replace it without debate.</p>",
    status: "published",
  },
  {
    title: "Cancellation Policy",
    slug: "cancellation",
    content:
      "<h2>Order Cancellation Window</h2><p>Orders can be cancelled free of charge within 2 hours of placement or before dispatch confirmation. Once your order has dispatched from our atelier, it cannot be cancelled in transit, but can be returned upon delivery per our Refund Policy.</p><h2>How to Cancel</h2><p>To request a cancellation, visit your Account Dashboard or email care@ojas.in immediately with your order number.</p>",
    status: "published",
  },
  {
    title: "FAQ",
    slug: "faq",
    content:
      "<h2>Frequently Asked Questions</h2><p>Find answers to common questions about OJAS Ayurvedic rituals, cold-pressed botanicals, order tracking, shipping, and returns. Our customer care team is also available Monday to Saturday to assist you directly.</p>",
    status: "published",
  },
  {
    title: "Contact Us",
    slug: "contact",
    content:
      "<h2>Get in Touch with Our Atelier</h2><p>Whether you need personalized Ayurvedic haircare advice, assistance with an existing order, or wholesale inquiries, our team in Bengaluru is here to help.</p><p>Email: care@ojas.in<br />Hours: Monday–Saturday, 10:00–18:00 IST</p>",
    status: "published",
  },
  {
    title: "About Us",
    slug: "about",
    content:
      "<h2>The OJAS Story — Ayurvedic Atelier</h2><p>OJAS began when formulation chemist Meera Iyer brought her grandmother's traditional hair oil recipes into the laboratory. Discovering that industrial heat destroyed key phytonutrients, OJAS was born to marry cold-pressed botanical extraction with rigorous modern clinical standards.</p><h2>Our Craft</h2><p>Every batch is formulated in small quantities at our atelier in Bengaluru, using wild-harvested herbs including Bhringraj, Amla, Brahmi, and Hibiscus.</p>",
    status: "published",
  },
];

const pageSchema = z.object({
  title: z.string().trim().min(2, "Title is required"),
  slug: z.string().trim().optional(),
  content: z.string().optional().default(""),
  status: z.enum(["published", "draft"]).default("published"),
  featuredImage: z.string().optional().default(""),
  author: z.string().optional().default("OJAS Editorial Team"),
  publishedAt: z.string().optional(),
  seoTitle: z.string().optional(),
  metaDescription: z.string().optional(),
  keywords: z.union([z.string(), z.array(z.string())]).optional(),
});

export const GET = withErrorHandling("admin/support-pages/list", async (request: Request) => {
  const gate = await requireAdminApi();
  if (gate.response) return gate.response;

  const url = new URL(request.url);
  const status = url.searchParams.get("status");
  const query = url.searchParams.get("q");

  await connectDb();

  // Auto-seed default pages if DB is empty
  const countInDb = await PolicyPageModel.countDocuments();
  if (countInDb === 0) {
    for (const p of DEFAULT_PAGES) {
      await PolicyPageModel.create({
        title: p.title,
        slug: p.slug,
        content: p.content,
        status: p.status as "published" | "draft",
        author: "OJAS Editorial Team",
        publishedAt: new Date(),
        seo: {
          metaTitle: `${p.title} | OJAS`,
          metaDescription: `${p.title} of OJAS — Ayurvedic Atelier.`,
          secondaryKeywords: [],
          schemaType: "WebPage",
        },
      });
    }
  }

  const filter: Record<string, unknown> = {};
  if (status && status !== "all") {
    filter.status = status;
  }
  if (query) {
    filter.$or = [
      { title: { $regex: query, $options: "i" } },
      { slug: { $regex: query, $options: "i" } },
    ];
  }

  const items = await PolicyPageModel.find(filter).sort({ updatedAt: -1 }).lean();

  // Compute counts across all pages matching search query (unfiltered by status)
  const countFilter = query
    ? {
        $or: [
          { title: { $regex: query, $options: "i" } },
          { slug: { $regex: query, $options: "i" } },
        ],
      }
    : {};
  const allMatching = await PolicyPageModel.find(countFilter).select("status").lean();

  const total = allMatching.length;
  const publishedCount = allMatching.filter((i) => i.status === "published").length;
  const draftCount = allMatching.filter((i) => i.status === "draft").length;

  return NextResponse.json({
    items,
    counts: {
      total,
      published: publishedCount,
      draft: draftCount,
    },
  });
});

export const POST = withErrorHandling("admin/support-pages/create", async (request: Request) => {
  const gate = await requireAdminApi();
  if (gate.response) return gate.response;

  const { data, response: bad } = await parseBody(request, pageSchema);
  if (bad) return bad;

  await connectDb();

  const generatedSlug = data.slug && data.slug.trim() ? slugify(data.slug) : slugify(data.title);

  const existing = await PolicyPageModel.findOne({ slug: generatedSlug });
  if (existing) {
    return jsonError(409, "slug_conflict", `A support page with slug '${generatedSlug}' already exists.`);
  }

  const keywordsList = Array.isArray(data.keywords)
    ? data.keywords
    : typeof data.keywords === "string"
      ? data.keywords.split(",").map((k) => k.trim()).filter(Boolean)
      : [];

  const created = await PolicyPageModel.create({
    title: data.title,
    slug: generatedSlug,
    content: data.content,
    status: data.status,
    featuredImage: data.featuredImage,
    author: data.author || "OJAS Editorial Team",
    publishedAt: data.publishedAt ? new Date(data.publishedAt) : new Date(),
    seo: {
      metaTitle: data.seoTitle || `${data.title} | OJAS`,
      metaDescription: data.metaDescription || `${data.title} of OJAS — Ayurvedic Atelier.`,
      secondaryKeywords: keywordsList,
      schemaType: "WebPage",
    },
  });

  return NextResponse.json({ item: created }, { status: 201 });
});
