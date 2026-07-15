import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import mongoose, { Types } from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

let mongod: MongoMemoryServer;

// The dynamic resource routes call revalidatePath, which needs a Next.js
// request context — neutralise it for unit tests.
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

// Session control: each test sets the fake session user.
const sessionUser: { current: { id: string; email: string; role: string } | null } = { current: null };
vi.mock("next-auth", () => ({
  getServerSession: vi.fn(async () => (sessionUser.current ? { user: sessionUser.current } : null)),
}));
vi.mock("@/lib/auth/options", () => ({ authOptions: {} }));

function asRole(role: string) {
  sessionUser.current = { id: new Types.ObjectId().toString(), email: `${role}@ojas.in`, role };
}

function jsonRequest(url: string, method: string, body?: unknown): Request {
  return new Request(url, {
    method,
    headers: { "Content-Type": "application/json" },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
}

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongod.getUri("ojas-admin-test");
  process.env.NEXTAUTH_SECRET = "test-secret-at-least-16-chars";
  const { connectDb } = await import("@/lib/db");
  await connectDb();
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

beforeEach(async () => {
  sessionUser.current = null;
  const models = await import("@/models");
  await Promise.all([
    models.AnnouncementModel.deleteMany({}),
    models.ProductModel.deleteMany({}),
    models.ReviewModel.deleteMany({}),
    models.AuditLogModel.deleteMany({}),
    models.OrderModel.deleteMany({}),
    models.UserModel.deleteMany({}),
    models.SettingsModel.deleteMany({}),
  ]);
});

describe("crypto (payment keys at rest)", () => {
  it("round-trips secrets and rejects tampering", async () => {
    const { encryptSecret, decryptSecret } = await import("@/lib/crypto");
    const secret = "rzp_test_abcDEF123";
    const stored = encryptSecret(secret);
    expect(stored).not.toContain(secret);
    expect(decryptSecret(stored)).toBe(secret);
    // Same plaintext → different ciphertext (random salt/iv).
    expect(encryptSecret(secret)).not.toBe(stored);
    // Tampered payloads fail authentication.
    const tampered = Buffer.from(stored, "base64");
    tampered[tampered.length - 1] = tampered[tampered.length - 1]! ^ 0xff;
    expect(() => decryptSecret(tampered.toString("base64"))).toThrow();
  });
});

describe("admin API guard", () => {
  it("rejects anonymous, customer and under-privileged roles", async () => {
    const { GET, POST } = await import("@/app/api/admin/resources/[resource]/route");
    const ctx = { params: Promise.resolve({ resource: "announcements" }) };

    // Anonymous → 401
    let res = await GET(jsonRequest("http://x/api/admin/resources/announcements", "GET"), ctx);
    expect(res.status).toBe(401);

    // Customer → 403
    asRole("customer");
    res = await GET(jsonRequest("http://x/api/admin/resources/announcements", "GET"), ctx);
    expect(res.status).toBe(403);

    // Support can read…
    asRole("support");
    res = await GET(jsonRequest("http://x/api/admin/resources/announcements", "GET"), ctx);
    expect(res.status).toBe(200);
    // …but not write.
    res = await POST(jsonRequest("http://x/api/admin/resources/announcements", "POST", { message: "hi there" }), ctx);
    expect(res.status).toBe(403);

    // Manager can write.
    asRole("manager");
    res = await POST(jsonRequest("http://x/api/admin/resources/announcements", "POST", { message: "hi there" }), ctx);
    expect(res.status).toBe(201);
  });
});

describe("resource registry CRUD", () => {
  it("creates, updates and deletes an announcement with audit entries", async () => {
    asRole("manager");
    const list = await import("@/app/api/admin/resources/[resource]/route");
    const item = await import("@/app/api/admin/resources/[resource]/[id]/route");
    const listCtx = { params: Promise.resolve({ resource: "announcements" }) };

    const created = await list.POST(
      jsonRequest("http://x", "POST", { message: "July batch is live", order: 1, active: true }),
      listCtx,
    );
    expect(created.status).toBe(201);
    const { item: doc } = (await created.json()) as { item: { _id: string } };

    const itemCtx = { params: Promise.resolve({ resource: "announcements", id: doc._id }) };
    const updated = await item.PATCH(jsonRequest("http://x", "PATCH", { message: "August batch is live" }), itemCtx);
    expect(updated.status).toBe(200);

    const models = await import("@/models");
    const fresh = await models.AnnouncementModel.findById(doc._id).lean();
    expect(fresh?.message).toBe("August batch is live");

    const deleted = await item.DELETE(jsonRequest("http://x", "DELETE"), itemCtx);
    expect(deleted.status).toBe(200);
    expect(await models.AnnouncementModel.findById(doc._id)).toBeNull();

    const audits = await models.AuditLogModel.find({}).lean();
    expect(audits.map((a) => a.action).sort()).toEqual([
      "announcements.create",
      "announcements.delete",
      "announcements.update",
    ]);
  });

  it("validates payloads per resource schema", async () => {
    asRole("manager");
    const { POST } = await import("@/app/api/admin/resources/[resource]/route");
    const res = await POST(
      jsonRequest("http://x", "POST", { code: "X", type: "percent" }), // too short + no percent
      { params: Promise.resolve({ resource: "coupons" }) },
    );
    expect(res.status).toBe(400);
  });
});

describe("inventory adjustment", () => {
  it("adjusts stock with an audit trail and blocks negative results", async () => {
    asRole("manager");
    const models = await import("@/models");
    const product = await models.ProductModel.create({
      name: "Audit Oil",
      slug: "audit-oil",
      status: "active",
      format: "oil",
      variants: [{ sku: "OJ-A-100", label: "100 ml", pricePaise: 245_000, stockOnHand: 5 }],
    });

    const { POST } = await import("@/app/api/admin/inventory/route");
    const ok = await POST(
      jsonRequest("http://x", "POST", {
        productId: String(product._id),
        sku: "oj-a-100",
        delta: 20,
        reason: "July batch received",
      }),
    );
    expect(ok.status).toBe(200);
    let fresh = await models.ProductModel.findById(product._id).lean();
    expect(fresh?.variants[0]?.stockOnHand).toBe(25);

    const blocked = await POST(
      jsonRequest("http://x", "POST", {
        productId: String(product._id),
        sku: "OJ-A-100",
        delta: -100,
        reason: "typo",
      }),
    );
    expect(blocked.status).toBe(409);
    fresh = await models.ProductModel.findById(product._id).lean();
    expect(fresh?.variants[0]?.stockOnHand).toBe(25); // unchanged

    const audit = await models.AuditLogModel.findOne({ action: "inventory.adjust" }).lean();
    expect(audit).not.toBeNull();
    expect((audit?.after as { reason?: string })?.reason).toBe("July batch received");
  });
});

describe("review moderation", () => {
  it("recomputes product rating aggregates on status change", async () => {
    asRole("support");
    const models = await import("@/models");
    const product = await models.ProductModel.create({
      name: "Rated Oil",
      slug: "rated-oil",
      status: "active",
      format: "oil",
      variants: [{ sku: "OJ-R-100", label: "100 ml", pricePaise: 245_000, stockOnHand: 5 }],
    });
    const review = await models.ReviewModel.create({
      product: product._id,
      authorName: "Asha",
      rating: 4,
      body: "Lovely",
      status: "pending",
    });
    await models.ReviewModel.create({
      product: product._id,
      authorName: "Ravi",
      rating: 2,
      body: "Not for me",
      status: "rejected",
    });

    const { PATCH } = await import("@/app/api/admin/reviews/[id]/route");
    const res = await PATCH(jsonRequest("http://x", "PATCH", { status: "approved" }), {
      params: Promise.resolve({ id: String(review._id) }),
    });
    expect(res.status).toBe(200);

    const fresh = await models.ProductModel.findById(product._id).lean();
    expect(fresh?.ratingCount).toBe(1); // rejected review stays invisible
    expect(fresh?.ratingAvg).toBe(4);
  });
});

describe("analytics aggregation", () => {
  it("aggregates revenue, AOV and coupon report from real orders", async () => {
    const models = await import("@/models");
    const base = {
      email: "a@example.com",
      items: [
        {
          product: new Types.ObjectId(),
          productName: "Oil",
          variantSku: "S1",
          variantLabel: "100ml",
          quantity: 1,
          unitPricePaise: 200_000,
          lineTotalPaise: 200_000,
        },
      ],
      amounts: { subtotalPaise: 200_000, discountPaise: 0, shippingPaise: 0, taxPaise: 30_508, totalPaise: 200_000 },
      shippingAddress: {
        fullName: "A",
        phone: "9876543210",
        line1: "x",
        city: "b",
        state: "KA",
        postalCode: "560001",
        country: "IN",
      },
      statusHistory: [],
      payment: { provider: "cod" as const, status: "pending" as const },
    };
    await models.OrderModel.create({ ...base, orderNumber: "OJ-2026-100001", status: "processing" });
    await models.OrderModel.create({
      ...base,
      orderNumber: "OJ-2026-100002",
      status: "paid",
      couponCode: "FIRSTRITUAL",
      amounts: { ...base.amounts, discountPaise: 20_000, totalPaise: 180_000 },
    });
    await models.OrderModel.create({ ...base, orderNumber: "OJ-2026-100003", status: "cancelled" });

    const { getAnalytics } = await import("@/lib/admin/analytics");
    const summary = await getAnalytics(30);

    expect(summary.totals.orders).toBe(2); // cancelled excluded
    expect(summary.totals.revenuePaise).toBe(380_000);
    expect(summary.totals.aovPaise).toBe(190_000);
    expect(summary.couponReport).toEqual([
      { code: "FIRSTRITUAL", uses: 1, discountPaise: 20_000, revenuePaise: 180_000 },
    ]);
    expect(summary.revenueByDay).toHaveLength(30);
    expect(summary.revenueByDay.at(-1)?.revenuePaise).toBe(380_000); // today
  });
});
