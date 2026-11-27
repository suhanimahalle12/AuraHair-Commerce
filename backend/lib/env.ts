import { z } from "zod";

/**
 * Server-side environment validation — the single place env vars are read.
 * Validation is lazy (first access) so tooling without a full runtime env
 * can still import modules; misconfiguration fails fast on first real use.
 */
const envSchema = z.object({
  MONGODB_URI: z
    .string()
    .optional()
    .transform((v) => (v && v.trim() ? v : "mongodb://127.0.0.1:27017/ojas"))
    .refine((val) => /^mongodb(\+srv)?:\/\//.test(val), "MONGODB_URI must be a mongodb:// or mongodb+srv:// URI"),
  NEXT_PUBLIC_SITE_URL: z
    .string()
    .optional()
    .transform((v) => (v && v.trim() ? v : "http://localhost:3000")),
  LOG_LEVEL: z.enum(["trace", "debug", "info", "warn", "error", "fatal"]).default("info"),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),

  // Auth (Phase 1)
  NEXTAUTH_SECRET: z
    .string()
    .optional()
    .transform((v) => (v && v.trim() ? v : "p3B8gZ2xK9L2wN5qY7rV8tC6bN0mX1zQ7wT9vY8zU9a=")),
  NEXTAUTH_URL: z.string().url().optional(),
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),

  // Email
  RESEND_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().default("OJAS <onboarding@resend.dev>"),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().optional(),
  SMTP_SECURE: z
    .string()
    .optional()
    .transform((v) => v === "true"),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  SMTP_FROM: z.string().optional(),

  // Payments (Phase 3) — the active online gateway; COD is toggled in Settings
  PAYMENT_PROVIDER: z.enum(["razorpay", "stripe"]).default("razorpay"),
  RAZORPAY_KEY_ID: z.string().optional(),
  RAZORPAY_KEY_SECRET: z.string().optional(),
  RAZORPAY_WEBHOOK_SECRET: z.string().optional(),
  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),
  NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: z.string().optional(),
});

export type Env = z.infer<typeof envSchema>;

let cached: Env | null = null;

export function env(): Env {
  if (cached) return cached;
  const rawEnv = {
    MONGODB_URI: process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/ojas",
    NEXTAUTH_SECRET: process.env.NEXTAUTH_SECRET || "p3B8gZ2xK9L2wN5qY7rV8tC6bN0mX1zQ7wT9vY8zU9a=",
    ...process.env,
  };
  const parsed = envSchema.safeParse(rawEnv);
  if (!parsed.success) {
    const details = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    throw new Error(`Invalid environment configuration — ${details}`);
  }
  cached = parsed.data;
  return cached;
}

/** True when a Google OAuth app is configured (enables the Google sign-in option). */
export function googleAuthEnabled(): boolean {
  const e = env();
  return Boolean(e.GOOGLE_CLIENT_ID && e.GOOGLE_CLIENT_SECRET);
}

export function razorpayConfigured(): boolean {
  const e = env();
  return Boolean(e.RAZORPAY_KEY_ID && e.RAZORPAY_KEY_SECRET);
}

export function stripeConfigured(): boolean {
  return Boolean(env().STRIPE_SECRET_KEY);
}

/** The online gateway that is both selected AND has credentials; null = COD only. */
export function activeGateway(): "razorpay" | "stripe" | null {
  const e = env();
  if (e.PAYMENT_PROVIDER === "razorpay" && razorpayConfigured()) return "razorpay";
  if (e.PAYMENT_PROVIDER === "stripe" && stripeConfigured()) return "stripe";
  return null;
}
