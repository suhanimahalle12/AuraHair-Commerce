import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDb } from "@backend/lib/db";
import { parseBody, withErrorHandling } from "@/lib/api";
import { requireAdminApi } from "@/lib/admin/apiGuard";
import { audit } from "@/lib/admin/audit";
import { revalidateStorefront } from "@/lib/admin/revalidate";
import { encryptSecret } from "@/lib/crypto";
import { SettingsModel } from "@backend/models";

export const dynamic = "force-dynamic";

const settingsSchema = z
  .object({
    storeName: z.string().min(1).max(80),
    legalName: z.string().max(160),
    tagline: z.string().max(120),
    supportEmail: z.string().email().or(z.literal("")),
    contactNotificationEmail: z.string().email().or(z.literal("")),
    phone: z.string().max(30),
    address: z
      .object({
        line1: z.string().max(120),
        line2: z.string().max(120),
        city: z.string().max(60),
        state: z.string().max(60),
        postalCode: z.string().max(10),
        country: z.string().length(2),
      })
      .partial(),
    social: z
      .object({
        instagram: z.string().max(300),
        facebook: z.string().max(300),
        youtube: z.string().max(300),
        x: z.string().max(300),
        pinterest: z.string().max(300),
      })
      .partial(),
    googleBusinessProfileUrl: z.string().max(300),
    brandFacts: z.object({ oneLiner: z.string().max(500), foundingStory: z.string().max(1000) }).partial(),
    codEnabled: z.boolean(),
    freeShippingThresholdPaise: z.number().int().min(0),
    loyalty: z
      .object({
        pointsPer100Rupees: z.number().int().min(0).max(100),
        redeemPaisePerPoint: z.number().int().min(0).max(10_000),
        tiers: z
          .array(
            z.object({
              key: z.string().min(1).max(40),
              name: z.string().min(1).max(60),
              minLifetimePoints: z.number().int().min(0),
              perks: z.array(z.string().max(200)).max(10),
            }),
          )
          .max(6),
      })
      .partial(),
    email: z.object({ fromName: z.string().max(80), confirmationIntro: z.string().max(300) }).partial(),
    // SEO/AEO/GEO Control Center — Global tab (§7A)
    robotsTxt: z.string().max(10_000),
    llmsTxt: z.string().max(20_000),
    aiCrawlerPolicy: z
      .array(z.object({ bot: z.string().min(1).max(60), allow: z.boolean() }))
      .max(20),
    // Plaintext keys arrive here ONLY over this authed route and are
    // encrypted before touching the database. Empty string = leave unchanged.
    paymentSecrets: z
      .object({
        razorpayKeyId: z.string().max(120),
        razorpayKeySecret: z.string().max(200),
        razorpayWebhookSecret: z.string().max(200),
        stripeSecretKey: z.string().max(200),
        stripeWebhookSecret: z.string().max(200),
      })
      .partial(),
  })
  .partial();

function maskSettings(doc: Record<string, unknown>) {
  const paymentKeys = (doc.paymentKeys ?? {}) as Record<string, string | undefined>;
  return {
    ...doc,
    paymentKeys: undefined,
    paymentKeyStatus: {
      razorpayKeyId: paymentKeys.razorpayKeyId ?? "",
      razorpayKeySecret: Boolean(paymentKeys.razorpayKeySecretEnc),
      razorpayWebhookSecret: Boolean(paymentKeys.razorpayWebhookSecretEnc),
      stripeSecretKey: Boolean(paymentKeys.stripeSecretKeyEnc),
      stripeWebhookSecret: Boolean(paymentKeys.stripeWebhookSecretEnc),
    },
  };
}

export const GET = withErrorHandling("admin/settings/get", async () => {
  const { user, response } = await requireAdminApi("admin");
  if (!user) return response;
  await connectDb();
  const settings = await SettingsModel.findOne({ key: "store" }).lean();
  return NextResponse.json({ settings: settings ? maskSettings(settings) : null });
});

/** Settings writes are OWNER-only (payment keys, loyalty economics, NAP). */
export const PATCH = withErrorHandling("admin/settings/update", async (request: Request) => {
  const { user, response } = await requireAdminApi("admin");
  if (!user) return response;

  const { data, response: bad } = await parseBody(request, settingsSchema);
  if (bad) return bad;

  await connectDb();
  const settings =
    (await SettingsModel.findOne({ key: "store" })) ?? new SettingsModel({ key: "store" });

  const { paymentSecrets, ...plain } = data;
  settings.set(plain);

  if (paymentSecrets) {
    if (paymentSecrets.razorpayKeyId !== undefined && paymentSecrets.razorpayKeyId !== "") {
      settings.set({ "paymentKeys.razorpayKeyId": paymentSecrets.razorpayKeyId });
    }
    const encMap: [keyof typeof paymentSecrets, string][] = [
      ["razorpayKeySecret", "paymentKeys.razorpayKeySecretEnc"],
      ["razorpayWebhookSecret", "paymentKeys.razorpayWebhookSecretEnc"],
      ["stripeSecretKey", "paymentKeys.stripeSecretKeyEnc"],
      ["stripeWebhookSecret", "paymentKeys.stripeWebhookSecretEnc"],
    ];
    for (const [input, path] of encMap) {
      const value = paymentSecrets[input];
      if (value) settings.set({ [path]: encryptSecret(value) });
    }
  }

  await settings.save();
  await audit({
    actorId: user.id,
    actorEmail: user.email,
    action: "settings.update",
    entityType: "Settings",
    after: { fields: Object.keys(data), secretsTouched: Object.keys(paymentSecrets ?? {}) },
  });
  revalidateStorefront();
  return NextResponse.json({
    settings: maskSettings(settings.toObject() as unknown as Record<string, unknown>),
  });
});
