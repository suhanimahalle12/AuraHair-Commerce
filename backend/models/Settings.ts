import { Schema } from "mongoose";
import { intValidator } from "@backend/models/common";
import { getModel } from "@backend/models/registry";

/** Known AI crawlers exposed as allow/block toggles (CLAUDE.md §7 GEO).
 *  Default: all ALLOWED — the owner explicitly wants AI discoverability. */
export const KNOWN_AI_CRAWLERS = [
  "GPTBot",
  "ClaudeBot",
  "Google-Extended",
  "PerplexityBot",
  "CCBot",
  "Amazonbot",
] as const;

export interface AiCrawlerPolicy {
  bot: string;
  allow: boolean;
}

export interface LoyaltyTier {
  key: string;
  name: string;
  minLifetimePoints: number;
  perks: string[];
}

/**
 * Singleton store-wide configuration (key is always "store").
 * Brand facts + NAP live here ONCE and feed Organization/sameAs JSON-LD,
 * llms.txt, and every on-page NAP mention — never retyped per page.
 */
export interface Settings {
  key: "store";
  // Store identity / NAP
  storeName: string;
  legalName?: string;
  tagline: string;
  supportEmail?: string;
  /** Where contact-form submissions are emailed (CLAUDE.md §3.18). */
  contactNotificationEmail?: string;
  phone?: string;
  address: {
    line1?: string;
    line2?: string;
    city?: string;
    state?: string;
    postalCode?: string;
    country: string;
  };
  social: {
    instagram?: string;
    facebook?: string;
    youtube?: string;
    x?: string;
    pinterest?: string;
  };
  googleBusinessProfileUrl?: string;
  brandFacts: { oneLiner?: string; foundingStory?: string };
  // Commerce
  currency: "INR";
  codEnabled: boolean;
  /** 0 = free-shipping progress bar disabled. */
  freeShippingThresholdPaise: number;
  loyalty: {
    /** Points earned per ₹100 spent (integer math only). */
    pointsPer100Rupees: number;
    /** Redemption value: paise of discount per point. */
    redeemPaisePerPoint: number;
    tiers: LoyaltyTier[];
  };
  /** Transactional email voice (used by the branded email builders). */
  email: {
    fromName?: string;
    confirmationIntro?: string;
  };
  /**
   * Gateway keys entered via admin Settings — encrypted at rest (AES-256-GCM,
   * see src/lib/crypto.ts). Resolution order: Settings → env vars.
   */
  paymentKeys: {
    razorpayKeyId?: string;
    razorpayKeySecretEnc?: string;
    razorpayWebhookSecretEnc?: string;
    stripeSecretKeyEnc?: string;
    stripeWebhookSecretEnc?: string;
  };
  // SEO / AEO / GEO global controls (Control Center → Global tab)
  aiCrawlerPolicy: AiCrawlerPolicy[];
  /** Raw admin-editable robots.txt body; AI-crawler toggles are appended on render. */
  robotsTxt: string;
  llmsTxt: string;
  sitemapLastGeneratedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const AiCrawlerPolicySchema = new Schema<AiCrawlerPolicy>(
  {
    bot: { type: String, required: true, trim: true },
    allow: { type: Boolean, default: true },
  },
  { _id: false },
);

const LoyaltyTierSchema = new Schema<LoyaltyTier>(
  {
    key: { type: String, required: true, trim: true, lowercase: true },
    name: { type: String, required: true, trim: true },
    minLifetimePoints: { type: Number, required: true, validate: intValidator, min: 0 },
    perks: { type: [String], default: [] },
  },
  { _id: false },
);

const SettingsSchema = new Schema<Settings>(
  {
    key: { type: String, enum: ["store"], default: "store", unique: true },
    storeName: { type: String, default: "OJAS", trim: true },
    legalName: { type: String, trim: true },
    tagline: { type: String, default: "Ayurvedic Atelier", trim: true },
    supportEmail: { type: String, lowercase: true, trim: true },
    contactNotificationEmail: { type: String, lowercase: true, trim: true },
    phone: { type: String, trim: true },
    address: {
      line1: { type: String, trim: true },
      line2: { type: String, trim: true },
      city: { type: String, trim: true },
      state: { type: String, trim: true },
      postalCode: { type: String, trim: true },
      country: { type: String, trim: true, default: "IN" },
    },
  },
  { timestamps: true },
);

SettingsSchema.add({
  social: {
    instagram: { type: String, trim: true },
    facebook: { type: String, trim: true },
    youtube: { type: String, trim: true },
    x: { type: String, trim: true },
    pinterest: { type: String, trim: true },
  },
  googleBusinessProfileUrl: { type: String, trim: true },
  brandFacts: {
    oneLiner: { type: String, trim: true },
    foundingStory: { type: String, trim: true },
  },
  currency: { type: String, enum: ["INR"], default: "INR" },
  codEnabled: { type: Boolean, default: true },
  freeShippingThresholdPaise: { type: Number, default: 0, validate: intValidator, min: 0 },
  loyalty: {
    pointsPer100Rupees: { type: Number, default: 5, validate: intValidator, min: 0 },
    redeemPaisePerPoint: { type: Number, default: 100, validate: intValidator, min: 0 },
    tiers: { type: [LoyaltyTierSchema], default: [] },
  },
});

SettingsSchema.add({
  email: {
    fromName: { type: String, trim: true },
    confirmationIntro: { type: String, trim: true },
  },
  paymentKeys: {
    razorpayKeyId: { type: String, trim: true },
    razorpayKeySecretEnc: { type: String },
    razorpayWebhookSecretEnc: { type: String },
    stripeSecretKeyEnc: { type: String },
    stripeWebhookSecretEnc: { type: String },
  },
});

SettingsSchema.add({
  aiCrawlerPolicy: {
    type: [AiCrawlerPolicySchema],
    default: () => KNOWN_AI_CRAWLERS.map((bot) => ({ bot, allow: true })),
  },
  robotsTxt: { type: String, default: "User-agent: *\nAllow: /" },
  llmsTxt: { type: String, default: "" },
  sitemapLastGeneratedAt: { type: Date, default: null },
});

export const SettingsModel = getModel<Settings>("Settings", SettingsSchema);
