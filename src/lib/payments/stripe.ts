import crypto from "node:crypto";
import { logger } from "@/lib/logger";
import { getStripeKeys } from "@/lib/payments/keys";

/**
 * Stripe integration (secondary gateway per spec §6) via Checkout Sessions —
 * a complete hosted payment flow with zero client-side SDK. Enabled by
 * setting PAYMENT_PROVIDER=stripe plus keys in .env; no code changes.
 */

const API_BASE = "https://api.stripe.com/v1";

async function authHeader(): Promise<string> {
  const { secretKey } = await getStripeKeys();
  if (!secretKey) throw new Error("Stripe is not configured (Settings → Payments, or env)");
  return `Bearer ${secretKey}`;
}

export async function createStripeCheckoutSession(params: {
  amountPaise: number;
  orderNumber: string;
  customerEmail: string;
  successUrl: string;
  cancelUrl: string;
}): Promise<{ id: string; url: string }> {
  const body = new URLSearchParams({
    mode: "payment",
    customer_email: params.customerEmail,
    success_url: params.successUrl,
    cancel_url: params.cancelUrl,
    "metadata[orderNumber]": params.orderNumber,
    "line_items[0][quantity]": "1",
    "line_items[0][price_data][currency]": "inr",
    "line_items[0][price_data][unit_amount]": String(params.amountPaise),
    "line_items[0][price_data][product_data][name]": `OJAS order ${params.orderNumber}`,
  });

  const response = await fetch(`${API_BASE}/checkout/sessions`, {
    method: "POST",
    headers: { Authorization: await authHeader(), "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!response.ok) {
    const text = await response.text();
    logger.error({ status: response.status, body: text }, "Stripe session creation failed");
    throw new Error(`Stripe session creation failed (${response.status})`);
  }
  const session = (await response.json()) as { id: string; url: string };
  return { id: session.id, url: session.url };
}

/** Stripe-Signature: t=<ts>,v1=<hmac sha256 of `${t}.${rawBody}`>. */
export async function verifyStripeWebhookSignature(params: {
  rawBody: string;
  signatureHeader: string;
  webhookSecret?: string;
  toleranceSeconds?: number;
}): Promise<boolean> {
  const secret = params.webhookSecret ?? (await getStripeKeys()).webhookSecret;
  if (!secret) return false;

  const parts = new Map(
    params.signatureHeader.split(",").map((p) => {
      const [k, ...rest] = p.split("=");
      return [k?.trim() ?? "", rest.join("=")] as const;
    }),
  );
  const timestamp = parts.get("t");
  const signature = parts.get("v1");
  if (!timestamp || !signature) return false;

  const tolerance = params.toleranceSeconds ?? 300;
  const age = Math.abs(Date.now() / 1000 - Number(timestamp));
  if (!Number.isFinite(age) || age > tolerance) return false;

  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${timestamp}.${params.rawBody}`)
    .digest("hex");
  const bufA = Buffer.from(expected, "utf8");
  const bufB = Buffer.from(signature, "utf8");
  return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
}
