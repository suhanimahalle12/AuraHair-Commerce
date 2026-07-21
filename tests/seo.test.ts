import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import mongoose, { Types } from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

let mongod: MongoMemoryServer;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongod.getUri("ojas-seo-test");
  process.env.NEXTAUTH_SECRET = "test-secret-at-least-16-chars";
  process.env.NEXT_PUBLIC_SITE_URL = "http://localhost:3000";
  const { connectDb } = await import("@backend/lib/db");
  await connectDb();
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

beforeEach(async () => {
  const models = await import("@backend/models");
  await Promise.all([
    models.ProductModel.deleteMany({}),
    models.BlogPostModel.deleteMany({}),
    models.RedirectModel.deleteMany({}),
    models.SettingsModel.deleteMany({}),
    models.SystemPageSeoModel.deleteMany({}),
  ]);
});

function testProduct(overrides: Record<string, unknown> = {}) {
  return {
    name: "Ritual Oil",
    slug: "ritual-oil",
    status: "active",
    format: "oil",
    shortDescription: "The founding formula.",
    images: [{ url: "/images/p.svg", alt: "Ritual Oil bottle", order: 0 }],
    variants: [
      { sku: "OJ-1", label: "100 ml", pricePaise: 245_000, stockOnHand: 5, isDefault: true },
      { sku: "OJ-2", label: "200 ml", pricePaise: 420_000, stockOnHand: 0 },
    ],
    ratingAvg: 4.8,
    ratingCount: 3,
    ...overrides,
  };
}

describe("JSON-LD builders", () => {
  it("builds Product + AggregateOffer + AggregateRating", async () => {
    const { productJsonLd } = await import("@/lib/jsonld");
    const graph = productJsonLd(testProduct() as never, { metaDescription: "Desc" }, { storeName: "OJAS" } as never);

    expect(graph["@type"]).toBe("Product");
    expect(graph.description).toBe("Desc");
    const offers = graph.offers as Record<string, unknown>;
    expect(offers["@type"]).toBe("AggregateOffer");
    expect(offers.lowPrice).toBe("2450.00");
    expect(offers.highPrice).toBe("4200.00");
    expect(offers.availability).toBe("https://schema.org/InStock");
    const rating = graph.aggregateRating as Record<string, unknown>;
    expect(rating.ratingValue).toBe(4.8);
    expect(rating.reviewCount).toBe(3);
  });

  it("omits AggregateRating with zero reviews and marks sold-out products", async () => {
    const { productJsonLd } = await import("@/lib/jsonld");
    const graph = productJsonLd(
      testProduct({
        ratingCount: 0,
        variants: [{ sku: "OJ-1", label: "100 ml", pricePaise: 245_000, stockOnHand: 0, stockReserved: 0 }],
      }) as never,
      undefined,
      null,
    );
    expect(graph.aggregateRating).toBeUndefined();
    expect((graph.offers as Record<string, unknown>).availability).toBe("https://schema.org/OutOfStock");
  });

  it("composes pages: custom JSON-LD replaces the primary but keeps breadcrumbs + FAQ", async () => {
    const { composePageJsonLd, webPageJsonLd } = await import("@/lib/jsonld");
    const graphs = composePageJsonLd({
      primary: webPageJsonLd({ name: "X", path: "/x" }),
      seo: {
        customJsonLd: { "@type": "MedicalWebPage", name: "Override" },
        faqEntries: [{ question: "Q?", answer: "A." }],
      },
      breadcrumbs: [
        { name: "Home", path: "/" },
        { name: "X", path: "/x" },
      ],
    });
    expect(graphs).toHaveLength(3);
    expect(graphs[0]?.["@type"]).toBe("MedicalWebPage"); // override wins
    expect(graphs[1]?.["@type"]).toBe("BreadcrumbList"); // kept
    expect(graphs[2]?.["@type"]).toBe("FAQPage"); // kept
    const crumbs = graphs[1]?.itemListElement as { item: string }[];
    expect(crumbs[1]?.item).toBe("http://localhost:3000/x");
  });

  it("builds Organization with deduped sameAs from settings + page entityLinks", async () => {
    const { organizationJsonLd } = await import("@/lib/jsonld");
    const graph = organizationJsonLd(
      { storeName: "OJAS", social: { instagram: "https://ig.example/o" } } as never,
      ["https://ig.example/o", "https://en.wikipedia.org/wiki/Ojas"],
    );
    expect(graph.sameAs).toEqual(["https://ig.example/o", "https://en.wikipedia.org/wiki/Ojas"]);
  });
});

describe("robots.txt builder", () => {
  it("appends AI-crawler toggles and the sitemap line", async () => {
    const { buildRobotsTxt } = await import("@/lib/robots");
    const txt = buildRobotsTxt({
      robotsTxt: "User-agent: *\nDisallow: /admin",
      aiCrawlerPolicy: [
        { bot: "GPTBot", allow: true },
        { bot: "CCBot", allow: false },
      ],
    } as never);

    expect(txt).toContain("Disallow: /admin");
    expect(txt).toMatch(/User-agent: GPTBot\nAllow: \//);
    expect(txt).toMatch(/User-agent: CCBot\nDisallow: \//);
    expect(txt).toContain("Sitemap: http://localhost:3000/sitemap.xml");
  });

  it("defaults every known AI crawler to allowed", async () => {
    const { buildRobotsTxt } = await import("@/lib/robots");
    const txt = buildRobotsTxt(null);
    for (const bot of ["GPTBot", "ClaudeBot", "PerplexityBot"]) {
      expect(txt).toMatch(new RegExp(`User-agent: ${bot}\\nAllow: /`));
    }
  });
});

describe("sitemap builder", () => {
  it("includes live content, excludes drafts and noindexed pages", async () => {
    const models = await import("@backend/models");
    await models.ProductModel.create(testProduct());
    await models.ProductModel.create(
      testProduct({
        name: "Draft",
        slug: "draft-oil",
        status: "draft",
        variants: [
          { sku: "OJ-3", label: "100 ml", pricePaise: 245_000, stockOnHand: 5, isDefault: true },
          { sku: "OJ-4", label: "200 ml", pricePaise: 420_000, stockOnHand: 0 },
        ],
      }),
    );
    await models.ProductModel.create(
      testProduct({
        name: "Hidden",
        slug: "hidden-oil",
        seo: { noindex: true },
        variants: [
          { sku: "OJ-5", label: "100 ml", pricePaise: 245_000, stockOnHand: 5, isDefault: true },
          { sku: "OJ-6", label: "200 ml", pricePaise: 420_000, stockOnHand: 0 },
        ],
      }),
    );
    await models.BlogPostModel.create({
      title: "Post",
      slug: "post",
      author: { name: "M" },
      status: "published",
      publishedAt: new Date(),
    });

    const { buildSitemapEntries, sitemapXml } = await import("@/lib/sitemap");
    const entries = await buildSitemapEntries();
    const paths = entries.map((e) => e.path);

    expect(paths).toContain("/products/ritual-oil");
    expect(paths).not.toContain("/products/draft-oil");
    expect(paths).not.toContain("/products/hidden-oil");
    expect(paths).toContain("/journal/post");
    expect(paths).toContain("/");

    const xml = sitemapXml(entries);
    expect(xml).toContain("<loc>http://localhost:3000/products/ritual-oil</loc>");
  });
});

describe("redirect resolution", () => {
  it("normalizes paths and resolves only active redirects", async () => {
    const models = await import("@backend/models");
    await models.RedirectModel.create({ fromPath: "/old-oil", toPath: "/products/ritual-oil", statusCode: 301 });
    await models.RedirectModel.create({ fromPath: "/dead", toPath: "/", statusCode: 302, active: false });

    const { resolveRedirect } = await import("@/lib/redirects");
    expect(await resolveRedirect("/old-oil")).toEqual({ toPath: "/products/ritual-oil", statusCode: 301 });
    expect(await resolveRedirect("/OLD-OIL/")).toEqual({ toPath: "/products/ritual-oil", statusCode: 301 });
    expect(await resolveRedirect("/old-oil?utm=x")).toEqual({ toPath: "/products/ritual-oil", statusCode: 301 });
    expect(await resolveRedirect("/dead")).toBeNull();
    expect(await resolveRedirect("/never-existed")).toBeNull();
  });
});

describe("SEO Center", () => {
  it("computes checklist flags", async () => {
    const { computeChecklist } = await import("@/lib/admin/seoCenter");

    const empty = computeChecklist({});
    expect(empty.status).toBe("red");
    expect(empty.flags.map((f) => f.message)).toContain("Missing meta title");

    const healthy = computeChecklist({
      metaTitle: "A tidy title",
      metaDescription: "A description of reasonable length.",
      quickAnswer: "Answer.",
      citationSummary: "Summary.",
      lastFactCheckedAt: new Date(),
    });
    expect(healthy.status).toBe("green");

    const stale = computeChecklist({
      metaTitle: "T",
      metaDescription: "D",
      quickAnswer: "Q",
      citationSummary: "C",
      lastFactCheckedAt: new Date(Date.now() - 200 * 86_400_000),
    });
    expect(stale.status).toBe("amber");
  });

  it("saves SEO onto a product and blocks publish without a fact-check date", async () => {
    const models = await import("@backend/models");
    const product = await models.ProductModel.create(testProduct({ status: "draft" }));
    const { saveSeoPage, PublishGateError } = await import("@/lib/admin/seoCenter");
    const actorId = new Types.ObjectId().toString();

    // Publish without lastFactCheckedAt → gate.
    await expect(
      saveSeoPage({
        type: "product",
        id: String(product._id),
        seo: { metaTitle: "New title" },
        publish: true,
        actorId,
      }),
    ).rejects.toThrow(PublishGateError);

    // Save draft works and stamps the audit line.
    await saveSeoPage({
      type: "product",
      id: String(product._id),
      seo: { metaTitle: "New title", quickAnswer: "The answer." },
      actorId,
    });
    let fresh = await models.ProductModel.findById(product._id).lean();
    expect(fresh?.seo.metaTitle).toBe("New title");
    expect(fresh?.seo.quickAnswer).toBe("The answer.");
    expect(String(fresh?.seo.updatedBy)).toBe(actorId);
    expect(fresh?.status).toBe("draft"); // untouched

    // With a fact-check date, publish flips the product live.
    await saveSeoPage({
      type: "product",
      id: String(product._id),
      seo: { lastFactCheckedAt: new Date() },
      publish: true,
      actorId,
    });
    fresh = await models.ProductModel.findById(product._id).lean();
    expect(fresh?.status).toBe("active");
    expect(fresh?.seo.metaTitle).toBe("New title"); // merge preserved earlier fields
  });

  it("loads and saves system-page singletons (created on demand)", async () => {
    const { loadSeoPage, saveSeoPage } = await import("@/lib/admin/seoCenter");
    const actorId = new Types.ObjectId().toString();

    const page = await loadSeoPage("system", "home");
    expect(page.descriptor.path).toBe("/");

    await saveSeoPage({
      type: "system",
      id: "home",
      seo: { quickAnswer: "OJAS is a premium Ayurvedic haircare atelier." },
      actorId,
    });
    const models = await import("@backend/models");
    const doc = await models.SystemPageSeoModel.findOne({ pageKey: "home" }).lean();
    expect(doc?.seo.quickAnswer).toContain("Ayurvedic haircare atelier");
  });
});
