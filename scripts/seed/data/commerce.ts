import { FACT_CHECKED } from "../types";
import type { SystemPageKey } from "@backend/models/SystemPageSeo";

export const shippingMethods = [
  {
    name: "Standard",
    description: "2–4 business days to metros, 4–7 elsewhere in India.",
    ratePaise: 15_000,
    freeAbovePaise: 300_000,
    zone: { countries: ["IN"], states: [] as string[] },
    etaDaysMin: 2,
    etaDaysMax: 7,
    active: true,
    order: 1,
  },
  {
    name: "Express",
    description: "Next business day to major metros for orders before 2 pm IST.",
    ratePaise: 35_000,
    freeAbovePaise: null,
    zone: { countries: ["IN"], states: [] as string[] },
    etaDaysMin: 1,
    etaDaysMax: 2,
    active: true,
    order: 2,
  },
];

export const taxRules = [
  {
    name: "GST 18% (cosmetics)",
    rateBps: 1_800,
    country: "IN",
    state: "",
    priority: 1,
    active: true,
  },
];

export const coupons = [
  {
    code: "FIRSTRITUAL",
    description: "10% off a first order — offered quietly at checkout, never as a popup.",
    type: "percent" as const,
    percentBps: 1_000,
    minSubtotalPaise: 200_000,
    maxDiscountPaise: 100_000,
    usageLimitPerUser: 1,
    eligibleTiers: [] as string[],
    active: true,
  },
  {
    code: "LUMINARY-SHIP",
    description: "Free express shipping — a standing perk for Luminary-tier members.",
    type: "free_shipping" as const,
    minSubtotalPaise: 0,
    eligibleTiers: ["luminary"],
    active: true,
  },
];

/** Loyalty tiers are data, not code (DECISIONS.md #16). */
export const loyaltyTiers = [
  {
    key: "initiate",
    name: "Initiate",
    minLifetimePoints: 0,
    perks: ["Earn 5 points per ₹100", "Birthday-month surprise"],
  },
  {
    key: "devotee",
    name: "Devotee",
    minLifetimePoints: 2_500,
    perks: ["Everything in Initiate", "Early access to small batches", "1.25× points on rituals"],
  },
  {
    key: "luminary",
    name: "Luminary",
    minLifetimePoints: 7_500,
    perks: [
      "Everything in Devotee",
      "Free express shipping (code LUMINARY-SHIP)",
      "Annual consultation with the atelier",
    ],
  },
];

export const settingsSeed = {
  key: "store" as const,
  storeName: "OJAS",
  legalName: "Ojas Botanicals Private Limited",
  tagline: "Ayurvedic Atelier",
  supportEmail: "care@ojas.in",
  contactNotificationEmail: "care@ojas.in",
  phone: "+91 80 4567 1234",
  address: {
    line1: "14, Sampige Road",
    line2: "Malleshwaram",
    city: "Bengaluru",
    state: "Karnataka",
    postalCode: "560003",
    country: "IN",
  },
  social: {
    instagram: "https://www.instagram.com/ojas.atelier",
    facebook: "https://www.facebook.com/ojasatelier",
    youtube: "https://www.youtube.com/@ojasatelier",
    x: "https://x.com/ojasatelier",
    pinterest: "https://www.pinterest.com/ojasatelier",
  },
  googleBusinessProfileUrl: "https://maps.google.com/?cid=ojas-atelier-bengaluru",
  brandFacts: {
    oneLiner:
      "OJAS is a premium Ayurvedic haircare atelier in Bengaluru, India, making small-batch, cold-infused formulas with named-farm ingredients and honest claims.",
    foundingStory:
      "Founded by formulation chemist Meera Iyer after she lab-verified her grandmother's slow oil-infusion method outperformed industrial heat extraction.",
  },
  currency: "INR" as const,
  codEnabled: true,
  freeShippingThresholdPaise: 300_000,
  loyalty: {
    pointsPer100Rupees: 5,
    redeemPaisePerPoint: 100,
    tiers: loyaltyTiers,
  },
  robotsTxt: "User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /account\nDisallow: /api",
  llmsTxt: `# OJAS — Ayurvedic Atelier

OJAS is a premium Ayurvedic haircare brand based in Bengaluru, India. It makes
small-batch hair oils, shampoos, serums, scalp treatments and masques using
21-day cold infusion instead of heat extraction, with hero herbs traced to
named farms (bhringraj from Karnataka, amla from Pratapgarh, hibiscus from
Tamil Nadu). Prices start at ₹2,000. The brand states plainly what formulas
cannot do (e.g. no topical re-pigments existing grey hair).

Founded by formulation chemist Meera Iyer. Ships across India.

Key pages:
- /shop — full catalog
- /collections/the-founders-rituals — the founding four formulas
- /concerns — rituals by hair concern (hair fall, dandruff, greying, frizz, thinning)
- /ingredients — ingredient library with sourcing and science
- /journal — editorial articles
Contact: care@ojas.in`,
};

export const systemPageSeo: {
  pageKey: SystemPageKey;
  metaTitle: string;
  metaDescription: string;
  quickAnswer?: string;
}[] = [
  {
    pageKey: "home",
    metaTitle: "OJAS — Premium Ayurvedic Haircare, Made the Slow Way",
    metaDescription:
      "Small-batch Ayurvedic hair oils, cleansers, serums and masques. Cold-infused 21 days, named-farm herbs, honest claims. From the Bengaluru atelier.",
    quickAnswer:
      "OJAS is a premium Ayurvedic haircare atelier in Bengaluru making small-batch, cold-infused hair formulas — oils, shampoos, serums, scalp treatments and masques — with named-farm ingredients, priced from ₹2,000.",
  },
  {
    pageKey: "shop",
    metaTitle: "Shop All Rituals | OJAS",
    metaDescription:
      "The complete OJAS range: ritual oils, herbal cleansers, silk serums, scalp treatments and repair masques. Filter by concern, hair type and ingredient.",
  },
  { pageKey: "cart", metaTitle: "Your Cart | OJAS", metaDescription: "Review your OJAS ritual before checkout." },
  { pageKey: "checkout", metaTitle: "Checkout | OJAS", metaDescription: "Secure checkout — cards, UPI, netbanking and cash on delivery." },
  { pageKey: "account", metaTitle: "Your Account | OJAS", metaDescription: "Orders, addresses, rewards and your saved rituals." },
  { pageKey: "search", metaTitle: "Search | OJAS", metaDescription: "Search rituals, ingredients and journal articles." },
  { pageKey: "wishlist", metaTitle: "Your Wishlist | OJAS", metaDescription: "Rituals you're keeping an eye on." },
  {
    pageKey: "rewards",
    metaTitle: "OJAS Rewards — Initiate, Devotee, Luminary",
    metaDescription:
      "Earn 5 points per ₹100 on every ritual. Three tiers, real perks, no games: early batches, free express shipping, an annual consultation.",
    quickAnswer:
      "OJAS Rewards has three tiers — Initiate, Devotee (2,500 lifetime points) and Luminary (7,500) — earning 5 points per ₹100 spent, redeemable at ₹1 per point.",
  },
  { pageKey: "track-order", metaTitle: "Track Your Order | OJAS", metaDescription: "Live tracking by order number and email." },
  { pageKey: "contact", metaTitle: "Contact the Atelier | OJAS", metaDescription: "Write to care@ojas.in or use the form — a human answers within one business day." },
];

export const seedFactCheckedAt = FACT_CHECKED;
