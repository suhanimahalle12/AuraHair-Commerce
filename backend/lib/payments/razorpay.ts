import crypto from "node:crypto";
import { logger } from "@/lib/logger";
import { getRazorpayKeys } from "@/lib/payments/keys";

/**
 * Razorpay integration via its REST API (no SDK dependency; the API surface
 * used here is three endpoints and two HMAC checks). Test mode works with
 * test-mode keys from the Razorpay dashboard — see .env.example. Credentials
 * resolve via Settings (admin-entered, encrypted) → env.
 */

const API_BASE = "https://api.razorpay.com/v1";

async function authHeader(): Promise<string> {
  const { keyId, keySecret } = await getRazorpayKeys();
  if (!keyId || !keySecret) {
    throw new Error("Razorpay keys are not configured (Settings → Payments, or env)");
  }
  return `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`;
}

export interface RazorpayOrder {
  id: string;
  amount: number;
  currency: string;
  status: string;
}

export async function createRazorpayOrder(params: {
  amountPaise: number;
  receipt: string;
}): Promise<RazorpayOrder> {
  const response = await fetch(`${API_BASE}/orders`, {
    method: "POST",
    headers: { Authorization: await authHeader(), "Content-Type": "application/json" },
    body: JSON.stringify({
      amount: params.amountPaise,
      currency: "INR",
      receipt: params.receipt,
      payment_capture: 1,
    }),
  });
  if (!response.ok) {
    const body = await response.text();
    logger.error({ status: response.status, body }, "Razorpay order creation failed");
    throw new Error(`Razorpay order creation failed (${response.status})`);
  }
  return (await response.json()) as RazorpayOrder;
}

function timingSafeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
}

/** Client-callback verification: HMAC-SHA256("orderId|paymentId", key secret). */
export async function verifyRazorpayPaymentSignature(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  signature: string;
  keySecret?: string;
}): Promise<boolean> {
  const secret = params.keySecret ?? (await getRazorpayKeys()).keySecret;
  if (!secret) return false;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${params.razorpayOrderId}|${params.razorpayPaymentId}`)
    .digest("hex");
  return timingSafeEqualHex(expected, params.signature);
}

/** Webhook verification: HMAC-SHA256(raw body, webhook secret). */
export async function verifyRazorpayWebhookSignature(params: {
  rawBody: string;
  signature: string;
  webhookSecret?: string;
}): Promise<boolean> {
  const secret = params.webhookSecret ?? (await getRazorpayKeys()).webhookSecret;
  if (!secret) return false;
  const expected = crypto.createHmac("sha256", secret).update(params.rawBody).digest("hex");
  return timingSafeEqualHex(expected, params.signature);
}
