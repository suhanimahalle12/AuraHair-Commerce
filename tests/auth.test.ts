import crypto from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

let mongod: MongoMemoryServer;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongod.getUri("ojas-auth-test");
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
  const { resetRateLimits } = await import("@backend/lib/rateLimit");
  resetRateLimits();
  const { UserModel } = await import("@backend/models/User");
  const { LoyaltyAccountModel } = await import("@backend/models/LoyaltyAccount");
  await UserModel.deleteMany({});
  await LoyaltyAccountModel.deleteMany({});
});

function jsonRequest(url: string, body: unknown, ip = "203.0.113.7"): Request {
  return new Request(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-forwarded-for": ip },
    body: JSON.stringify(body),
  });
}

describe("password hashing", () => {
  it("hashes and verifies; rejects wrong password", async () => {
    const { hashPassword, verifyPassword } = await import("@/lib/auth/passwords");
    const hash = await hashPassword("Ritual#2026");
    expect(hash).not.toContain("Ritual#2026");
    expect(await verifyPassword("Ritual#2026", hash)).toBe(true);
    expect(await verifyPassword("wrong-guess1", hash)).toBe(false);
  });
});

describe("rate limiter", () => {
  it("allows within the window and blocks beyond it", async () => {
    const { rateLimit } = await import("@backend/lib/rateLimit");
    for (let i = 0; i < 3; i++) expect(rateLimit("k", 3, 60_000).ok).toBe(true);
    const blocked = rateLimit("k", 3, 60_000);
    expect(blocked.ok).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
    expect(rateLimit("other-key", 3, 60_000).ok).toBe(true);
  });
});

describe("POST /api/auth/register", () => {
  it("creates a customer with a loyalty account", async () => {
    const { POST } = await import("@/app/api/auth/register/route");
    const { UserModel } = await import("@backend/models/User");
    const { LoyaltyAccountModel } = await import("@backend/models/LoyaltyAccount");

    const res = await POST(
      jsonRequest("http://localhost/api/auth/register", {
        name: "Asha Rao",
        email: "Asha@Example.com",
        password: "Ritual2026x",
      }),
    );
    expect(res.status).toBe(201);

    const user = await UserModel.findOne({ email: "asha@example.com" }).select("+passwordHash");
    expect(user).not.toBeNull();
    expect(user?.role).toBe("client");
    expect(user?.passwordHash).toBeTruthy();
    expect(await LoyaltyAccountModel.findOne({ user: user?._id })).not.toBeNull();
  });

  it("rejects duplicate emails with 409", async () => {
    const { POST } = await import("@/app/api/auth/register/route");
    const body = { name: "Asha", email: "asha@example.com", password: "Ritual2026x" };
    expect((await POST(jsonRequest("http://localhost/x", body))).status).toBe(201);
    const dup = await POST(jsonRequest("http://localhost/x", body));
    expect(dup.status).toBe(409);
    const parsed = (await dup.json()) as { error: { code: string } };
    expect(parsed.error.code).toBe("email_taken");
  });

  it("rejects weak passwords with field errors", async () => {
    const { POST } = await import("@/app/api/auth/register/route");
    const res = await POST(
      jsonRequest("http://localhost/x", { name: "Asha", email: "a@b.com", password: "short" }),
    );
    expect(res.status).toBe(400);
    const parsed = (await res.json()) as { error: { fields?: Record<string, string> } };
    expect(parsed.error.fields?.password).toBeTruthy();
  });

  it("rate limits after 5 attempts from one IP", async () => {
    const { POST } = await import("@/app/api/auth/register/route");
    for (let i = 0; i < 5; i++) {
      await POST(jsonRequest("http://localhost/x", { bad: true }, "198.51.100.9"));
    }
    const res = await POST(jsonRequest("http://localhost/x", { bad: true }, "198.51.100.9"));
    expect(res.status).toBe(429);
  });
});

describe("credentials verification", () => {
  it("authenticates valid credentials and rejects invalid ones", async () => {
    const { POST } = await import("@/app/api/auth/register/route");
    await POST(
      jsonRequest("http://localhost/x", { name: "Asha", email: "asha@example.com", password: "Ritual2026x" }),
    );
    const { verifyCredentials } = await import("@/lib/auth/credentials");

    const ok = await verifyCredentials("ASHA@example.com", "Ritual2026x");
    expect(ok?.email).toBe("asha@example.com");
    expect(ok?.role).toBe("client");

    expect(await verifyCredentials("asha@example.com", "wrong-pass1")).toBeNull();
    expect(await verifyCredentials("ghost@example.com", "Ritual2026x")).toBeNull();
  });
});

describe("password reset flow", () => {
  it("does not reveal whether an email exists", async () => {
    const { POST } = await import("@/app/api/auth/forgot-password/route");
    const res = await POST(jsonRequest("http://localhost/x", { email: "ghost@example.com" }));
    expect(res.status).toBe(200);
  });

  it("stores a token hash for known emails and resets the password with it", async () => {
    const { POST: register } = await import("@/app/api/auth/register/route");
    await register(
      jsonRequest("http://localhost/x", { name: "Asha", email: "asha@example.com", password: "OldPass2026" }),
    );

    const { POST: forgot } = await import("@/app/api/auth/forgot-password/route");
    expect((await forgot(jsonRequest("http://localhost/x", { email: "asha@example.com" }))).status).toBe(200);

    const { UserModel } = await import("@backend/models/User");
    const withToken = await UserModel.findOne({ email: "asha@example.com" }).select(
      "+passwordResetTokenHash +passwordResetExpiresAt",
    );
    expect(withToken?.passwordResetTokenHash).toBeTruthy();
    expect(withToken?.passwordResetExpiresAt?.getTime()).toBeGreaterThan(Date.now());

    // Simulate the emailed token deterministically: overwrite with a known one.
    const rawToken = crypto.randomBytes(32).toString("hex");
    withToken?.set({
      passwordResetTokenHash: crypto.createHash("sha256").update(rawToken).digest("hex"),
    });
    await withToken?.save();

    const { POST: reset } = await import("@/app/api/auth/reset-password/route");
    const bad = await reset(jsonRequest("http://localhost/x", { token: "f".repeat(64), password: "NewPass2026" }));
    expect(bad.status).toBe(400);

    const good = await reset(jsonRequest("http://localhost/x", { token: rawToken, password: "NewPass2026" }));
    expect(good.status).toBe(200);

    const { verifyCredentials } = await import("@/lib/auth/credentials");
    expect(await verifyCredentials("asha@example.com", "OldPass2026")).toBeNull();
    expect((await verifyCredentials("asha@example.com", "NewPass2026"))?.email).toBe("asha@example.com");

    // Token must be single-use.
    const reuse = await reset(jsonRequest("http://localhost/x", { token: rawToken, password: "Another2026" }));
    expect(reuse.status).toBe(400);
  });
});
