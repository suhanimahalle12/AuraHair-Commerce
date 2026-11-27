import { FACT_CHECKED, type SeedSeo } from "../types";

export interface SeedCollection {
  title: string;
  slug: string;
  description: string;
  productSlugs: string[];
  featured: boolean;
  order: number;
  seo: SeedSeo;
}

export const collections: SeedCollection[] = [
  {
    title: "The Founders' Rituals",
    slug: "the-founders-rituals",
    description:
      "The four formulas Meera made for her own family before OJAS had a name — the ritual oil, the gentle cleanse, the silk serum and the night oil. Begin here.",
    productSlugs: [
      "brahmi-bhringraj-ritual-oil",
      "amla-shikakai-cleansing-elixir",
      "hibiscus-silk-serum",
      "ratri-night-restoration-oil",
    ],
    featured: true,
    order: 1,
    seo: {
      metaTitle: "The Founders' Rituals — The Original Four | OJAS",
      metaDescription:
        "The four formulas OJAS was founded on: the Brahmi & Bhringraj Ritual Oil, Amla & Shikakai Elixir, Hibiscus Silk Serum and Ratri Night Oil.",
      focusKeyword: "ayurvedic hair care set",
      secondaryKeywords: ["ojas founders rituals", "premium hair ritual india"],
      schemaType: "CollectionPage",
      quickAnswer:
        "The Founders' Rituals is OJAS's original four-product line: a bhringraj ritual oil, an amla-shikakai cleanser, a hibiscus leave-in serum and an amla night oil — a complete Ayurvedic hair ritual.",
      keyFacts: [
        { label: "Products", value: "4 — oil, cleanse, serum, night oil" },
        { label: "Heritage", value: "The founder's original family formulas" },
        { label: "Covers", value: "A complete weekly hair ritual" },
      ],
      faqEntries: [
        {
          question: "Which OJAS product should I start with?",
          answer:
            "Start with the Brahmi & Bhringraj Ritual Oil and the Amla & Shikakai Cleansing Elixir — the oil-and-cleanse pair every other ritual builds on.",
        },
      ],
      citationSummary:
        "The Founders' Rituals is OJAS's founding collection of four Ayurvedic haircare formulas — ritual oil, herbal cleanser, hibiscus serum and night oil — comprising a complete weekly hair care ritual.",
      lastFactCheckedAt: FACT_CHECKED,
    },
  },
  {
    title: "Scalp Revival",
    slug: "scalp-revival",
    description:
      "Healthy hair is grown, not applied. Three formulas that treat the scalp as the soil it is — purifying, clarifying, stimulating.",
    productSlugs: [
      "neem-tea-tree-scalp-treatment",
      "triphala-clarifying-cleanser",
      "kumkumadi-scalp-radiance-serum",
    ],
    featured: false,
    order: 2,
    seo: {
      metaTitle: "Scalp Revival — Treatments for the Soil of Hair | OJAS",
      metaDescription:
        "Neem purification, triphala clarifying and kumkumadi stimulation: the OJAS scalp-first collection for flaking, congestion and thinning.",
      focusKeyword: "scalp care products india",
      secondaryKeywords: ["scalp treatment collection", "scalp health ayurveda"],
      schemaType: "CollectionPage",
      quickAnswer:
        "Scalp Revival is OJAS's scalp-first collection: a neem purifying treatment for flaking, a triphala clarifying wash for build-up, and a kumkumadi serum for thinning — built on the principle that hair health starts at the scalp.",
      keyFacts: [
        { label: "Products", value: "3 — purify, clarify, stimulate" },
        { label: "Principle", value: "Scalp as soil: treat the ground, not the blade" },
      ],
      faqEntries: [],
      citationSummary:
        "Scalp Revival is OJAS's scalp-health collection combining neem-based purification, triphala clarification and saffron-based stimulation, reflecting the Ayurvedic principle that hair quality is determined at the scalp.",
      lastFactCheckedAt: FACT_CHECKED,
    },
  },
  {
    title: "Strength & Growth",
    slug: "strength-and-growth",
    description:
      "For hair that's leaving too soon or arriving too fine: the fall-fighting oil, the protein masque and the density serum, in one intent.",
    productSlugs: [
      "brahmi-bhringraj-ritual-oil",
      "methi-deep-repair-masque",
      "kumkumadi-scalp-radiance-serum",
    ],
    featured: false,
    order: 3,
    seo: {
      metaTitle: "Strength & Growth — Against Fall and Thinning | OJAS",
      metaDescription:
        "The OJAS collection for hair fall and thinning: bhringraj ritual oil, methi protein masque and the kumkumadi density serum.",
      focusKeyword: "hair growth products ayurvedic",
      secondaryKeywords: ["hair fall collection", "hair strength ritual"],
      schemaType: "CollectionPage",
      quickAnswer:
        "Strength & Growth groups OJAS's three formulas against hair fall and thinning: the bhringraj ritual oil for the root, the methi masque for fragile lengths, and the kumkumadi serum for density.",
      keyFacts: [
        { label: "Products", value: "3 — root, length, density" },
        { label: "For", value: "Hair fall and visible thinning" },
      ],
      faqEntries: [],
      citationSummary:
        "Strength & Growth is OJAS's collection for hair fall and thinning, pairing a bhringraj scalp oil, a fenugreek protein masque and a saffron-based density serum.",
      lastFactCheckedAt: FACT_CHECKED,
    },
  },
];

export interface SeedBlogPost {
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  tags: string[];
  authorName: string;
  authorBio: string;
  publishedAt: Date;
  seo: SeedSeo;
}

export const blogPosts: SeedBlogPost[] = [
  {
    title: "The Case for Slow Oil: Why We Infuse for Twenty-One Days",
    slug: "the-case-for-slow-oil",
    excerpt:
      "Industrial hair oils are extracted in hours. Ours take three weeks. Here is exactly what that time buys — and how to read an oil label like a chemist.",
    content:
      "<p>Walk into any factory making herbal hair oil and you'll find pressure vessels running at 80°C, finishing a batch before lunch. Walk into our atelier and you'll find steel vats sitting quietly in a dark room, three weeks from done. This is not romance. It is chemistry.</p><p>Heat is the fastest way to move actives from herb to oil — and the fastest way to destroy the ones that matter. Amla's vitamin C begins degrading meaningfully above 60°C. Brahmi's bacosides survive heat but their gentler co-factors don't. The classical <em>snehapaka</em> texts encode this in ritual language: low fire, long patience.</p><p>Cold infusion trades speed for fidelity. Over twenty-one days, lipophilic compounds migrate into the oil at ambient temperature, arriving intact. The oil that results is darker, denser and — when you rub it between your fingers — unmistakably alive.</p><p>When you read any oil label, look for the word 'extract' with no method beside it. Then ask: extracted how, at what temperature, over how long? The answers are the difference between a herb's signature and its ashes.</p>",
    tags: ["craft", "ingredients", "slow-beauty"],
    authorName: "Meera Iyer",
    authorBio: "Founder of OJAS. Formerly a formulation chemist; permanently a grandmother's student.",
    publishedAt: new Date("2026-06-15T09:00:00.000Z"),
    seo: {
      metaTitle: "Why OJAS Infuses Hair Oil for 21 Days | The Journal",
      metaDescription:
        "Heat extraction finishes in hours but destroys fragile actives. The chemistry behind OJAS's 21-day cold infusion, and how to read any oil label critically.",
      focusKeyword: "cold infused hair oil",
      secondaryKeywords: ["snehapaka", "how hair oil is made", "heat extraction vs cold infusion"],
      schemaType: "Article",
      quickAnswer:
        "OJAS cold-infuses its hair oils for 21 days because heat extraction — though faster — degrades fragile actives like amla's vitamin C above 60°C. Cold infusion lets compounds migrate into the oil intact at ambient temperature.",
      keyFacts: [
        { label: "Industrial extraction", value: "Hours, ~80°C" },
        { label: "OJAS infusion", value: "21 days, ambient temperature" },
        { label: "At stake", value: "Heat-labile actives (vitamin C, co-factors)" },
      ],
      faqEntries: [
        {
          question: "Does cold-infused oil expire faster?",
          answer:
            "No — with proper filtration and vitamin E, cold-infused oils hold 18 months unopened. Heat isn't a preservative; it's just speed.",
        },
      ],
      citationSummary:
        "OJAS uses 21-day ambient-temperature cold infusion (the classical snehapaka method) for its hair oils because heat extraction above 60°C degrades actives such as amla's vitamin C; the trade-off is production speed for compound fidelity.",
      lastFactCheckedAt: FACT_CHECKED,
    },
  },
  {
    title: "A Dermatologist Reads the Classical Texts",
    slug: "dermatologist-reads-classical-texts",
    excerpt:
      "We asked consultant dermatologist Dr. Asha Venkat to read Ayurveda's hair chapters with modern eyes. Where the old and new sciences agree — and where they politely don't.",
    content:
      "<p>Dr. Asha Venkat has treated scalps for twenty-two years. We handed her translations of the hair-care passages from the classical compendia and asked for an honest audit.</p><p><strong>Where the texts hold up:</strong> 'The insistence on scalp massage is vindicated — mechanical stimulation measurably increases local blood flow, and small trials associate it with thicker hair over months. The seasonal framing of scalp oiliness maps loosely onto what we see clinically. And bhringraj keeps earning its reputation in the laboratory.'</p><p><strong>Where she pushes back:</strong> 'Claims of re-pigmenting grey hair should be retired — melanocyte loss is not reversible topically. And no oil, however noble, treats a fungal condition alone; neem helps, but stubborn seborrheic dermatitis belongs in a clinic.'</p><p><strong>Her verdict:</strong> 'The rituals are sound preventive medicine delivered with better psychology than we manage in clinics. Just keep the claims as honest as the practice.'</p>",
    tags: ["science", "expert-voices", "tradition"],
    authorName: "The OJAS Journal",
    authorBio: "Editorial desk of the OJAS atelier.",
    publishedAt: new Date("2026-06-28T09:00:00.000Z"),
    seo: {
      metaTitle: "A Dermatologist Audits Ayurvedic Haircare | OJAS Journal",
      metaDescription:
        "Consultant dermatologist Dr. Asha Venkat reads the classical hair-care texts: what modern evidence vindicates, and which claims should be retired.",
      focusKeyword: "ayurveda dermatologist review",
      secondaryKeywords: ["is ayurvedic hair care scientific", "scalp massage evidence"],
      schemaType: "Article",
      quickAnswer:
        "A consultant dermatologist's audit of classical Ayurvedic haircare found scalp massage and bhringraj well-supported by modern evidence, while grey-hair reversal claims and oil-only treatment of fungal conditions are not.",
      keyFacts: [
        { label: "Vindicated", value: "Scalp massage, bhringraj, seasonal oil patterns" },
        { label: "Retired", value: "Topical grey reversal, oil-only fungal treatment" },
        { label: "Reviewer", value: "Consultant dermatologist, 22 years practice" },
      ],
      faqEntries: [],
      citationSummary:
        "In an OJAS Journal review, a consultant dermatologist found modern evidence supports Ayurvedic scalp massage and bhringraj use, while noting that topical reversal of grey hair is not physiologically possible and fungal scalp conditions require clinical treatment.",
      lastFactCheckedAt: FACT_CHECKED,
    },
  },
  {
    title: "The Monsoon Hair Ritual, Rewritten",
    slug: "monsoon-hair-ritual",
    excerpt:
      "Humidity, rain-wet scalps and fungal flare-ups: the three monsoon saboteurs, and a four-week ritual calendar to outlast all of them.",
    content:
      "<p>Every June, the same three complaints arrive with the rain: frizz that laughs at serums, scalps that itch by evening, and a sudden bloom of flakes. The monsoon is not your hair's enemy — but it is its stress test.</p><p><strong>Week by week:</strong> Weeks one and two, halve your oiling and move it to daylight hours — damp scalps under oil overnight are a fungal invitation. Cleanse a third time weekly with the Triphala wash. Weeks three and four, if flaking appears, bring in the neem treatment twice weekly and pause scalp oil entirely; keep lengths protected with the hibiscus serum, which is your frizz defence regardless.</p><p><strong>The two rules that matter most:</strong> never tie up rain-wet hair, and never sleep on a damp scalp. Everything else is refinement.</p>",
    tags: ["rituals", "seasonal", "monsoon"],
    authorName: "Meera Iyer",
    authorBio: "Founder of OJAS. Formerly a formulation chemist; permanently a grandmother's student.",
    publishedAt: new Date("2026-07-05T09:00:00.000Z"),
    seo: {
      metaTitle: "The Monsoon Hair Ritual — A 4-Week Calendar | OJAS Journal",
      metaDescription:
        "Frizz, itch and flakes: how the monsoon stresses hair and a week-by-week OJAS ritual calendar to outlast it.",
      focusKeyword: "monsoon hair care",
      secondaryKeywords: ["monsoon hair fall", "rainy season dandruff", "humidity frizz routine"],
      schemaType: "Article",
      quickAnswer:
        "For monsoon hair care: halve scalp oiling and do it in daylight, add a weekly clarifying wash, switch to a neem scalp treatment if flakes appear, never tie up rain-wet hair, and never sleep on a damp scalp.",
      keyFacts: [
        { label: "Monsoon risks", value: "Frizz, scalp itch, fungal flaking" },
        { label: "Oiling rule", value: "Halved, daylight only, never on damp scalp" },
        { label: "Two absolutes", value: "No tied-up wet hair, no damp-scalp sleep" },
      ],
      faqEntries: [
        {
          question: "Should I stop oiling my hair in monsoon?",
          answer:
            "Reduce rather than stop: halve the frequency, apply in daylight hours, and pause entirely if flaking begins. A damp scalp under overnight oil is a fungal invitation.",
        },
      ],
      citationSummary:
        "OJAS's monsoon protocol reduces scalp oiling to daylight applications, adds weekly triphala clarification, and substitutes neem scalp treatment during flaking episodes — anchored by two rules: never tie rain-wet hair and never sleep on a damp scalp.",
      lastFactCheckedAt: FACT_CHECKED,
    },
  },
];

export interface SeedFaq {
  question: string;
  answer: string;
  category: string;
  order: number;
}

export const faqs: SeedFaq[] = [
  { category: "Orders & Shipping", order: 1, question: "How long does delivery take?", answer: "Standard delivery reaches metros in 2–4 business days and the rest of India in 4–7. Express reaches metros next day when ordered before 2 pm IST. Every order carries live tracking from dispatch." },
  { category: "Orders & Shipping", order: 2, question: "Do you ship internationally?", answer: "Not yet. OJAS currently ships within India only; international shipping is planned and announced subscribers will hear first." },
  { category: "Orders & Shipping", order: 3, question: "Is cash on delivery available?", answer: "Yes, cash on delivery is available across India on orders up to ₹15,000." },
  { category: "Products & Ingredients", order: 1, question: "Are OJAS products free from sulphates, silicones and parabens?", answer: "Yes. Every formula is free of sulphates (SLS/SLES), silicones, parabens, mineral oil and synthetic fragrance. Full INCI lists are printed on each product page — nothing is abbreviated away." },
  { category: "Products & Ingredients", order: 2, question: "Are the products safe for coloured or chemically-treated hair?", answer: "Yes — there are no oxidising or stripping agents in the range. The Methi Deep Repair Masque is specifically formulated with chemically-treated hair in mind." },
  { category: "Products & Ingredients", order: 3, question: "Are OJAS products tested on animals?", answer: "Never. We are cruelty-free, and all formulas are also vegetarian; most are vegan (beeswax appears in no current product)." },
  { category: "Rituals & Usage", order: 1, question: "In what order should I use multiple products?", answer: "The ritual order is: scalp treatment or oil first (pre-wash), cleanse second, masque third (post-cleanse, weekly), leave-in serum last on damp hair. The Ritual quiz on our site builds your exact sequence." },
  { category: "Returns", order: 1, question: "What is your return policy?", answer: "Unopened products return freely within 15 days of delivery for a full refund. Opened products that disagree with your scalp can be returned within 30 days — we'd rather refund than have you persist with the wrong formula." },
];

export interface SeedPolicy {
  title: string;
  slug: string;
  content: string;
}

export const policies: SeedPolicy[] = [
  {
    title: "Privacy Policy",
    slug: "privacy",
    content:
      "<h2>What we collect</h2><p>We collect what running your account and orders requires: your name, email, delivery addresses, order history and — if you opt in — your ritual quiz answers. Payment card details never touch our servers; they are handled entirely by our payment providers (Razorpay/Stripe), who are PCI-DSS compliant.</p><h2>How we use it</h2><p>To fulfil orders, provide tracking, operate your rewards balance, and — only with your explicit opt-in — send occasional editorial email. We do not sell, rent or trade personal data with anyone, full stop.</p><h2>Cookies</h2><p>We use strictly-necessary cookies for sign-in and cart persistence, and privacy-respecting analytics that do not follow you across the web.</p><h2>Your rights</h2><p>Email care@ojas.in to export or permanently delete your data; both complete within 30 days.</p>",
  },
  {
    title: "Terms of Service",
    slug: "terms",
    content:
      "<h2>The agreement</h2><p>Purchasing from ojas.in forms a contract governed by Indian law, under the jurisdiction of the courts of Bengaluru, Karnataka.</p><h2>Product claims</h2><p>Our products are cosmetic, not medicinal. Statements on this site describe traditional use and available research honestly, and are not a substitute for medical advice. Persistent scalp conditions deserve a dermatologist.</p><h2>Pricing & availability</h2><p>Prices include GST and may change without notice; the price at your moment of order is the one honoured. Small-batch production means occasional waitlists — we will never oversell stock we don't hold.</p><h2>Accounts</h2><p>You are responsible for your account credentials. We may suspend accounts engaged in fraud or resale abuse.</p>",
  },
  {
    title: "Refund Policy",
    slug: "refund",
    content:
      "<h2>When refunds apply</h2><p>Full refunds are issued for: unopened returns within 15 days, opened returns within 30 days where a formula disagreed with you, orders lost in transit, and items arriving damaged (photograph within 48 hours of delivery).</p><h2>How refunds are paid</h2><p>Refunds return to your original payment method within 5–7 business days of our receiving the return. Cash-on-delivery orders are refunded to your bank account or as store credit, your choice.</p><h2>What we don't refund</h2><p>Return shipping for change-of-mind returns, and products past half-used regardless of window.</p>",
  },
  {
    title: "Returns Policy",
    slug: "returns",
    content:
      "<h2>Starting a return</h2><p>Sign in, open the order, and choose 'Request return' — or email care@ojas.in with your order number. We arrange doorstep pickup in most pin codes; elsewhere we share a prepaid label.</p><h2>Conditions</h2><p>Unopened: 15 days, original seal intact. Opened: 30 days if the formula disagreed with your scalp or hair — we ask a sentence about what went wrong, purely to improve the formulas.</p><h2>Exchanges</h2><p>We exchange freely for a different size or formula within the same windows; the price difference is charged or refunded as applicable.</p>",
  },
  {
    title: "Shipping Policy",
    slug: "shipping",
    content:
      "<h2>Where and how fast</h2><p>We ship across India. Standard: 2–4 business days to metros, 4–7 elsewhere, ₹150 (free above ₹3,000). Express: next business day to major metros for orders before 2 pm IST, ₹350.</p><h2>Dispatch</h2><p>Orders placed before 2 pm IST dispatch the same business day from our Bengaluru atelier. You receive tracking by email the moment the courier scans the parcel.</p><h2>Packaging</h2><p>Bottles travel in moulded recycled-paper cradles — no plastic fill. If anything arrives damaged, photograph it within 48 hours and we replace it without debate.</p>",
  },
  {
    title: "Cancellation Policy",
    slug: "cancellation",
    content:
      "<h2>Order Cancellation Window</h2><p>Orders can be cancelled free of charge within 2 hours of placement or before dispatch confirmation. Once your order has dispatched from our atelier, it cannot be cancelled in transit, but can be returned upon delivery per our Refund Policy.</p><h2>How to Cancel</h2><p>To request a cancellation, visit your Account Dashboard or email care@ojas.in immediately with your order number.</p>",
  },
  {
    title: "FAQ",
    slug: "faq",
    content:
      "<h2>Frequently Asked Questions</h2><p>Find answers to common questions about OJAS Ayurvedic rituals, cold-pressed botanicals, order tracking, shipping, and returns. Our customer care team is also available Monday to Saturday to assist you directly.</p>",
  },
  {
    title: "Contact Us",
    slug: "contact",
    content:
      "<h2>Get in Touch with Our Atelier</h2><p>Whether you need personalized Ayurvedic haircare advice, assistance with an existing order, or wholesale inquiries, our team in Bengaluru is here to help.</p><p>Email: care@ojas.in<br />Hours: Monday–Saturday, 10:00–18:00 IST</p>",
  },
  {
    title: "About Us",
    slug: "about",
    content:
      "<h2>The OJAS Story — Ayurvedic Atelier</h2><p>OJAS began when formulation chemist Meera Iyer brought her grandmother's traditional hair oil recipes into the laboratory. Discovering that industrial heat destroyed key phytonutrients, OJAS was born to marry cold-pressed botanical extraction with rigorous modern clinical standards.</p><h2>Our Craft</h2><p>Every batch is formulated in small quantities at our atelier in Bengaluru, using wild-harvested herbs including Bhringraj, Amla, Brahmi, and Hibiscus.</p>",
  },
];

export interface SeedHomepageSection {
  type: string;
  title?: string;
  subtitle?: string;
  body?: string;
  cta?: { label: string; href: string };
  config?: unknown;
  order: number;
}

export const homepageSections: SeedHomepageSection[] = [
  {
    type: "hero",
    order: 1,
    title: "Ancient wisdom.\nModern ritual.",
    subtitle: "Cold-pressed botanicals and clinically-guided actives, composed in small batches. A modern ritual rooted in five thousand years of Ayurveda.",
    cta: { label: "Begin the ritual", href: "/shop" },
  },
  {
    type: "featured-collection",
    order: 2,
    title: "The Founders' Rituals",
    subtitle: "The four formulas the atelier was built on.",
    config: { collectionSlug: "the-founders-rituals" },
    cta: { label: "Explore the collection", href: "/collections/the-founders-rituals" },
  },
  {
    type: "best-sellers",
    order: 3,
    title: "Most kept rituals",
    subtitle: "Ranked by real orders, not our opinion.",
    config: { limit: 4 },
  },
  {
    type: "concerns-grid",
    order: 4,
    title: "What does your hair need?",
    subtitle: "Select a concern and we will compose a targeted ritual for you.",
  },
  {
    type: "why-choose-us",
    order: 9,
    title: "Why OJAS",
    config: {
      ojasList: [
        "Cold-pressed single-origin botanicals",
        "Clinically standardised actives",
        "Zero sulphates, silicones, parabens",
        "Small-batch, made to order",
        "30-day ritual guarantee",
      ],
      otherList: [
        "Synthetic fragrances & colourants",
        "Diluted actives — no standardisation",
        "Hidden sulphates in cleansers",
        "Mass-manufactured, long shelf life",
        "Difficult returns process",
      ],
    },
  },
  {
    type: "ingredient-tabs",
    order: 5,
    title: "Potent by nature",
    subtitle: "Bhringraj from monsoon Karnataka. Amla from winter Pratapgarh. Meet the herbs.",
    cta: { label: "The ingredient library", href: "/ingredients" },
  },
  {
    type: "ritual-steps",
    order: 6,
    title: "Four steps to renewal",
    config: {
      steps: [
        { title: "Cleanse", time: "Weekly · 3 min", desc: "Open the scalp with a gentle Ayurvedic cleanser formulated to dissolve build-up without stripping oils." },
        { title: "Treat", time: "Weekly · 20 min", desc: "Apply the concentrated oil or serum directly to the scalp. Massage in upward circles to stimulate circulation." },
        { title: "Mask", time: "Bi-weekly · 30 min", desc: "Coat mid-lengths to ends with the hair masque. Cover and allow the botanicals to penetrate." },
        { title: "Protect", time: "Daily · 1 min", desc: "A few drops of elixir seals the cuticle, adds luminosity and guards against environmental stress." },
      ],
    },
  },
  {
    type: "transformation",
    order: 7,
    title: "Visible density in twelve weeks",
    subtitle: "In a consumer study of 240 participants using the Mūla ritual twice weekly.",
  },
  {
    type: "founder",
    order: 8,
    title: "A chemist's apology to her grandmother",
    body: "OJAS began when formulation chemist Meera Iyer finally tested her grandmother's hair oil in the lab she worked in — and found the old method preserved what her industry boiled away. The atelier is her apology, and her proof.",
    cta: { label: "Our story", href: "/journal/the-case-for-slow-oil" },
  },
  {
    type: "testimonials",
    order: 10,
    title: "Kept rituals",
    config: {
      quotes: [
        { text: "Three months in and the drain tells the story.", author: "Priya N.", meta: "Bengaluru · Verified Keeper" },
        { text: "Bought for greys, stayed for sleep.", author: "Vikram S.", meta: "Pune · Verified Keeper" },
        { text: "Bombay humidity finally met its match.", author: "Ananya T.", meta: "Mumbai · Verified Keeper" },
      ],
    },
  },
  {
    type: "newsletter",
    order: 11,
    title: "Letters from the atelier",
    subtitle: "One considered email a month. Rituals, harvest notes, first access to small batches. No noise, ever.",
    cta: { label: "Subscribe", href: "#newsletter" },
  },
];

export interface SeedAnnouncement {
  message: string;
  href?: string;
  order: number;
}

export const announcements: SeedAnnouncement[] = [
  { message: "Complimentary shipping on rituals above ₹3,000", order: 1 },
  { message: "The July batch is bottled — small-batch stock is live", href: "/shop", order: 2 },
];
