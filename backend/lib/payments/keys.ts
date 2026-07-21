import { connectDb } from "@backend/lib/db";
import { env } from "@/lib/env";
import { decryptSecret } from "@/lib/crypto";
import { logger } from "@/lib/logger";
import { SettingsModel } from "@backend/models";

/**
 * Gateway credential resolution: admin-entered Settings keys (encrypted at
 * rest) take precedence; environment variables are the fallback. This lets
 * the non-technical owner rotate keys from the admin panel without deploys.
 */

function safeDecrypt(value: string | undefined): string | undefined {
  if (!value) return undefined;
  try {
    return decryptSecret(value);
  } catch (err) {
    logger.error({ err }, "stored payment key failed to decrypt (was NEXTAUTH_SECRET rotated?)");
    return undefined;
  }
}

export interface RazorpayKeys {
  keyId?: string;
  keySecret?: string;
  webhookSecret?: string;
}

export async function getRazorpayKeys(): Promise<RazorpayKeys> {
  await connectDb();
  const settings = await SettingsModel.findOne({ key: "store" }).select("paymentKeys").lean();
  const stored = settings?.paymentKeys;
  const e = env();
  return {
    keyId: stored?.razorpayKeyId || e.RAZORPAY_KEY_ID,
    keySecret: safeDecrypt(stored?.razorpayKeySecretEnc) || e.RAZORPAY_KEY_SECRET,
    webhookSecret: safeDecrypt(stored?.razorpayWebhookSecretEnc) || e.RAZORPAY_WEBHOOK_SECRET,
  };
}

export interface StripeKeys {
  secretKey?: string;
  webhookSecret?: string;
}

export async function getStripeKeys(): Promise<StripeKeys> {
  await connectDb();
  const settings = await SettingsModel.findOne({ key: "store" }).select("paymentKeys").lean();
  const stored = settings?.paymentKeys;
  const e = env();
  return {
    secretKey: safeDecrypt(stored?.stripeSecretKeyEnc) || e.STRIPE_SECRET_KEY,
    webhookSecret: safeDecrypt(stored?.stripeWebhookSecretEnc) || e.STRIPE_WEBHOOK_SECRET,
  };
}

/** The online gateway that is selected AND has usable credentials. */
export async function resolveActiveGateway(): Promise<"razorpay" | "stripe" | null> {
  const e = env();
  if (e.PAYMENT_PROVIDER === "razorpay") {
    const keys = await getRazorpayKeys();
    return keys.keyId && keys.keySecret ? "razorpay" : null;
  }
  const keys = await getStripeKeys();
  return keys.secretKey ? "stripe" : null;
}
