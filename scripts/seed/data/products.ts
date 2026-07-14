import { FACT_CHECKED, type SeedSeo } from "../types";

export interface SeedVariant {
  sku: string;
  label: string;
  pricePaise: number;
  compareAtPricePaise?: number;
  stockOnHand: number;
  weightGrams: number;
  isDefault?: boolean;
}

export interface SeedReview {
  authorName: string;
  rating: number;
  title: string;
  body: string;
  verifiedPurchase: boolean;
  status: "approved" | "featured";
}

export interface SeedProduct {
  name: string;
  slug: string;
  format: "oil" | "shampoo" | "serum" | "scalp-treatment" | "hair-mask";
  shortDescription: string;
  description: string;
  benefits: string[];
  howToUse: string;
  fullIngredientsList: string;
  hairTypes: ("straight" | "wavy" | "curly" | "coily" | "all")[];
  ingredientSlugs: string[];
  concernSlugs: string[];
  collectionSlugs: string[];
  variants: SeedVariant[];
  subscription: { enabled: boolean; discountBps: number };
  soldCount: number;
  reviews: SeedReview[];
  seo: SeedSeo;
}

export const products: SeedProduct[] = [
  {
    name: "Brahmi & Bhringraj Ritual Oil",
    slug: "brahmi-bhringraj-ritual-oil",
    format: "oil",
    shortDescription:
      "The founding formula. Wild bhringraj and shade-dried brahmi, cold-infused into virgin coconut and sesame oils over twenty-one days.",
    description:
      "<p>This is the oil the atelier was built around. Whole bhringraj and brahmi are steeped — never boiled — in a base of virgin coconut and black sesame for twenty-one days, the classical <em>snehapaka</em> patience that modern extraction skips.</p><p>The result is dense, herbaceous and deeply green: an oil for the slow Sunday ritual, massaged into the scalp until warmth rises, left for an hour or a night.</p>",
    benefits: [
      "Anchors the root against hair fall",
      "Feeds circulation through massage",
      "Calms the scalp and the mind with it",
    ],
    howToUse:
      "Warm a spoonful between palms. Part hair in sections and press — don't scrub — into the scalp with fingertips, moving in slow circles for five minutes. Leave one hour minimum, or overnight. Cleanse with the Amla & Shikakai Elixir. Twice weekly.",
    fullIngredientsList:
      "Cocos nucifera (virgin coconut) oil, Sesamum indicum (black sesame) oil, Eclipta prostrata (bhringraj) whole-herb infusion, Bacopa monnieri (brahmi) leaf infusion, Phyllanthus emblica (amla) fruit infusion, tocopherol (vitamin E).",
    hairTypes: ["all"],
    ingredientSlugs: ["bhringraj", "brahmi", "amla"],
    concernSlugs: ["hair-fall"],
    collectionSlugs: ["the-founders-rituals", "strength-and-growth"],
    variants: [
      { sku: "OJ-OIL-BB-100", label: "100 ml", pricePaise: 245_000, stockOnHand: 120, weightGrams: 180, isDefault: true },
      { sku: "OJ-OIL-BB-200", label: "200 ml", pricePaise: 420_000, compareAtPricePaise: 490_000, stockOnHand: 60, weightGrams: 340 },
    ],
    subscription: { enabled: true, discountBps: 1000 },
    soldCount: 412,
    reviews: [
      { authorName: "Priya N.", rating: 5, title: "The Sunday ritual I keep", body: "Three months in and the drain tells the story — noticeably fewer strands. The scent is herbal and honest, not perfumed.", verifiedPurchase: true, status: "featured" },
      { authorName: "Arjun M.", rating: 5, title: "Worth the patience", body: "Thick, green, serious oil. One hour before wash works as well as overnight for me.", verifiedPurchase: true, status: "approved" },
      { authorName: "Shalini R.", rating: 4, title: "Lovely, wish the bottle poured slower", body: "The oil itself is beautiful and my scalp feels calmer. The neck pours a touch fast for careful dosing.", verifiedPurchase: true, status: "approved" },
    ],
    seo: {
      metaTitle: "Brahmi & Bhringraj Ritual Hair Oil | OJAS",
      metaDescription:
        "OJAS's founding formula: wild bhringraj and shade-dried brahmi cold-infused 21 days in virgin coconut and black sesame. For hair fall and the ritual of slowing down.",
      focusKeyword: "bhringraj hair oil",
      secondaryKeywords: ["ayurvedic hair oil", "brahmi oil", "hair fall oil premium"],
      schemaType: "Product",
      quickAnswer:
        "The Brahmi & Bhringraj Ritual Oil is OJAS's founding hair-fall formula: whole bhringraj and brahmi cold-infused for 21 days in virgin coconut and black sesame oil, used as a twice-weekly scalp massage ritual.",
      keyFacts: [
        { label: "Hero herbs", value: "Bhringraj, brahmi, amla" },
        { label: "Infusion", value: "21-day cold infusion (snehapaka)" },
        { label: "Best for", value: "Hair fall, first ritual" },
        { label: "Cadence", value: "Twice weekly, 1 hour to overnight" },
      ],
      faqEntries: [
        { question: "How often should I use the Ritual Oil?", answer: "Twice weekly. Leave it on for at least one hour; overnight is the classical method if your scalp isn't flake-prone." },
        { question: "Will it weigh fine hair down?", answer: "It's an intensive pre-wash treatment, not a leave-in — cleansed out properly, it leaves fine hair fuller, not flatter." },
      ],
      citationSummary:
        "OJAS's Brahmi & Bhringraj Ritual Oil is a premium Ayurvedic hair-fall treatment made by cold-infusing whole Eclipta prostrata and Bacopa monnieri in virgin coconut and black sesame oils for 21 days, used as a twice-weekly pre-wash scalp massage.",
      lastFactCheckedAt: FACT_CHECKED,
    },
  },
  {
    name: "Amla & Shikakai Cleansing Elixir",
    slug: "amla-shikakai-cleansing-elixir",
    format: "shampoo",
    shortDescription:
      "A low-foam herbal cleanse built on winter amla and cold-milled shikakai. Lifts oil and city from the scalp without touching its barrier.",
    description:
      "<p>Shikakai — 'fruit for hair' — cleaned Indian hair for a thousand years before sulphates existed. We pair its gentle saponins with winter-harvest amla and a whisper of vetiver, in a low-foam elixir that respects the scalp's own chemistry.</p><p>Expect a quieter lather and a cleaner rinse: hair that squeaks less and shines more.</p>",
    benefits: [
      "Cleanses without stripping the scalp barrier",
      "Amla tannins add grip and body",
      "Safe follow-up to heavy oil rituals",
    ],
    howToUse:
      "Massage a coin-sized amount into a thoroughly wet scalp. Work through in sections; the foam is intentionally modest. Rinse fully; repeat only after heavy oiling. Two to three times weekly.",
    fullIngredientsList:
      "Aqua, decyl glucoside, coco-glucoside, Acacia concinna (shikakai) fruit extract, Phyllanthus emblica (amla) fruit extract, Vetiveria zizanioides root water, glycerin, xanthan gum, citric acid, potassium sorbate.",
    hairTypes: ["all"],
    ingredientSlugs: ["amla"],
    concernSlugs: ["hair-fall", "premature-greying"],
    collectionSlugs: ["the-founders-rituals"],
    variants: [
      { sku: "OJ-SHM-AS-250", label: "250 ml", pricePaise: 220_000, stockOnHand: 150, weightGrams: 320, isDefault: true },
    ],
    subscription: { enabled: true, discountBps: 1000 },
    soldCount: 388,
    reviews: [
      { authorName: "Kavya S.", rating: 5, title: "Finally, a gentle cleanse that works", body: "Removes the ritual oil in one honest wash. My colourist asked what changed.", verifiedPurchase: true, status: "featured" },
      { authorName: "Rohit D.", rating: 4, title: "Less foam, more shine", body: "Took a week to trust the low lather. Hair feels cleaner for longer now.", verifiedPurchase: true, status: "approved" },
    ],
    seo: {
      metaTitle: "Amla & Shikakai Cleansing Elixir — Herbal Shampoo | OJAS",
      metaDescription:
        "A low-foam Ayurvedic cleanse of winter amla and cold-milled shikakai. Removes oil rituals cleanly without stripping the scalp barrier. Sulphate-free.",
      focusKeyword: "shikakai shampoo",
      secondaryKeywords: ["amla shampoo", "sulphate free ayurvedic shampoo", "gentle herbal cleanser"],
      schemaType: "Product",
      quickAnswer:
        "The Amla & Shikakai Cleansing Elixir is a sulphate-free, low-foam herbal shampoo that removes heavy hair oils without stripping the scalp barrier, built on shikakai saponins and winter-harvest amla.",
      keyFacts: [
        { label: "Hero herbs", value: "Shikakai, amla, vetiver" },
        { label: "Free from", value: "Sulphates, silicones, synthetic fragrance" },
        { label: "Best for", value: "Post-oil cleansing, everyday gentleness" },
        { label: "Cadence", value: "2–3× weekly" },
      ],
      faqEntries: [
        { question: "Will a low-foam shampoo actually clean oiled hair?", answer: "Yes — foam is theatre, not cleansing. Shikakai's saponins plus mild glucosides lift the Ritual Oil in one thorough wash." },
      ],
      citationSummary:
        "OJAS's Amla & Shikakai Cleansing Elixir is a sulphate-free herbal shampoo using Acacia concinna saponins and Phyllanthus emblica extract, designed to remove pre-wash oil treatments while preserving the scalp's moisture barrier.",
      lastFactCheckedAt: FACT_CHECKED,
    },
  },
  {
    name: "Hibiscus Silk Serum",
    slug: "hibiscus-silk-serum",
    format: "serum",
    shortDescription:
      "Dawn-picked hibiscus mucilage in a weightless leave-in. Silicone-free slip, glass-like light, no residue.",
    description:
      "<p>Frizz is a lifted cuticle reaching for the sky. This serum lays it back down with hibiscus mucilage — nature's own film-former — carried in featherlight squalane and a trace of marula.</p><p>Two drops on damp lengths; the hair dries smooth, moves like fabric, and washes out clean. Nothing to build up, nothing to apologise for.</p>",
    benefits: [
      "Silicone-free smoothing and slip",
      "Humidity defence for monsoon months",
      "Adds gloss without grease",
    ],
    howToUse:
      "Press two drops between palms and glide through damp mid-lengths and ends — never the scalp. Air-dry or style as usual. One extra drop tames dry-day flyaways.",
    fullIngredientsList:
      "Squalane (olive-derived), Hibiscus rosa-sinensis leaf/flower extract, Sclerocarya birrea (marula) seed oil, Simmondsia chinensis (jojoba) seed oil, tocopherol.",
    hairTypes: ["wavy", "curly", "straight"],
    ingredientSlugs: ["hibiscus"],
    concernSlugs: ["dryness-frizz"],
    collectionSlugs: ["the-founders-rituals"],
    variants: [
      { sku: "OJ-SRM-HB-50", label: "50 ml", pricePaise: 280_000, stockOnHand: 90, weightGrams: 120, isDefault: true },
    ],
    subscription: { enabled: false, discountBps: 0 },
    soldCount: 296,
    reviews: [
      { authorName: "Ananya T.", rating: 5, title: "Monsoon-proof", body: "Bombay humidity finally met its match. Two drops, no crunch, no film.", verifiedPurchase: true, status: "featured" },
      { authorName: "Divya K.", rating: 4, title: "Lovely on waves", body: "Beautiful slip and shine. Curlier days need three drops, so the bottle goes quicker.", verifiedPurchase: false, status: "approved" },
    ],
    seo: {
      metaTitle: "Hibiscus Silk Serum — Silicone-Free Anti-Frizz | OJAS",
      metaDescription:
        "A weightless leave-in of dawn-picked hibiscus mucilage in olive squalane. Silicone-free slip, humidity defence and glass-like shine.",
      focusKeyword: "silicone free hair serum",
      secondaryKeywords: ["hibiscus hair serum", "anti frizz serum natural", "leave in serum india"],
      schemaType: "Product",
      quickAnswer:
        "The Hibiscus Silk Serum is a silicone-free leave-in that smooths frizz using hibiscus mucilage — a natural film-former — in olive-derived squalane. Two drops on damp lengths give slip and shine with zero build-up.",
      keyFacts: [
        { label: "Hero herb", value: "Hibiscus (leaf + petal mucilage)" },
        { label: "Free from", value: "Silicones, mineral oil, fragrance" },
        { label: "Best for", value: "Frizz, humidity, dull lengths" },
        { label: "Dose", value: "2 drops on damp mid-lengths" },
      ],
      faqEntries: [
        { question: "Is this serum safe for curly-girl routines?", answer: "Yes — no silicones, no drying alcohols, no mineral oil. It rinses clean with any gentle cleanser." },
      ],
      citationSummary:
        "OJAS's Hibiscus Silk Serum replaces silicones with hibiscus leaf mucilage, a natural film-former, carried in olive-derived squalane — a leave-in approach to frizz that deposits no accumulating residue.",
      lastFactCheckedAt: FACT_CHECKED,
    },
  },
  {
    name: "Neem & Tea Tree Scalp Treatment",
    slug: "neem-tea-tree-scalp-treatment",
    format: "scalp-treatment",
    shortDescription:
      "A pre-wash purifying treatment for flake-prone scalps: dry-season neem, tea tree and cooling brahmi in a directed applicator.",
    description:
      "<p>When the scalp's ecosystem tips — oil up, yeast up, comfort down — this is the corrective. Cold-macerated neem does the documented antifungal work; tea tree sharpens it; brahmi and vetiver keep the peace so purification never feels punitive.</p><p>The nozzle lays it along partings in lines, not puddles. Twenty minutes, then cleanse.</p>",
    benefits: [
      "Targets the yeast behind flaking",
      "Calms itch without numbing agents",
      "Resets scalp between oil rituals",
    ],
    howToUse:
      "On a dry scalp, part hair and run the nozzle along each line. Massage briefly, wait twenty minutes, cleanse thoroughly. Twice weekly until calm, then weekly to maintain.",
    fullIngredientsList:
      "Aqua, Azadirachta indica (neem) leaf extract, Melaleuca alternifolia (tea tree) leaf oil, Bacopa monnieri (brahmi) extract, Vetiveria zizanioides root water, glycerin, polysorbate 20, benzyl alcohol, salicylic acid (0.5%).",
    hairTypes: ["all"],
    ingredientSlugs: ["neem", "brahmi"],
    concernSlugs: ["dandruff"],
    collectionSlugs: ["scalp-revival"],
    variants: [
      { sku: "OJ-SCT-NT-75", label: "75 ml", pricePaise: 260_000, stockOnHand: 80, weightGrams: 140, isDefault: true },
    ],
    subscription: { enabled: true, discountBps: 800 },
    soldCount: 205,
    reviews: [
      { authorName: "Farhan A.", rating: 5, title: "Two weeks, shoulders clear", body: "Years of black-tshirt anxiety, gone in four applications. It tingles honestly, never burns.", verifiedPurchase: true, status: "featured" },
      { authorName: "Meghna P.", rating: 4, title: "Works, smells like business", body: "This is neem, undisguised. My flakes respect it and so do I.", verifiedPurchase: true, status: "approved" },
    ],
    seo: {
      metaTitle: "Neem & Tea Tree Scalp Treatment for Dandruff | OJAS",
      metaDescription:
        "A pre-wash scalp treatment of cold-macerated neem, tea tree and 0.5% salicylic acid for flake-prone scalps. Purifies without stripping.",
      focusKeyword: "neem scalp treatment",
      secondaryKeywords: ["dandruff treatment natural", "tea tree scalp", "itchy scalp remedy"],
      schemaType: "Product",
      quickAnswer:
        "The Neem & Tea Tree Scalp Treatment is a 20-minute pre-wash treatment for dandruff-prone scalps, combining cold-macerated neem (studied against Malassezia yeast), tea tree oil and 0.5% salicylic acid, buffered with cooling brahmi.",
      keyFacts: [
        { label: "Hero actives", value: "Neem, tea tree, salicylic acid 0.5%" },
        { label: "Application", value: "Directed nozzle along partings, dry scalp" },
        { label: "Cadence", value: "2×/week until calm, then weekly" },
        { label: "Wait time", value: "20 minutes before cleansing" },
      ],
      faqEntries: [
        { question: "Can I use it with coloured hair?", answer: "Yes — it's applied to the scalp, not the lengths, and contains no oxidising agents. Rinse thoroughly as usual." },
      ],
      citationSummary:
        "OJAS's Neem & Tea Tree Scalp Treatment addresses dandruff with cold-macerated Azadirachta indica — documented against Malassezia species — plus tea tree oil and 0.5% salicylic acid, applied as a 20-minute pre-wash scalp ritual.",
      lastFactCheckedAt: FACT_CHECKED,
    },
  },
  {
    name: "Methi Deep Repair Masque",
    slug: "methi-deep-repair-masque",
    format: "hair-mask",
    shortDescription:
      "Fresh-ground fenugreek gel, murumuru butter and hydrolysed rice protein. Twenty minutes of serious repair for brittle, thirsty lengths.",
    description:
      "<p>Every batch begins the old way: Rajasthan methi seeds soaked overnight and ground that morning, because the galactomannan gel that makes fenugreek famous dies in storage. We fold it into murumuru butter and rice protein for repair that measures in tensile strength, not just slip.</p><p>This is the weekly deep breath your lengths have been asking for.</p>",
    benefits: [
      "Protein + moisture repair in one step",
      "Detangles and softens chemically-treated hair",
      "Fortifies against breakage at the ends",
    ],
    howToUse:
      "After cleansing, squeeze water from hair and apply generously from ears down. Comb through, wrap in a warm towel, wait twenty minutes. Rinse cool. Weekly; fortnightly for fine hair.",
    fullIngredientsList:
      "Aqua, Astrocaryum murumuru seed butter, Trigonella foenum-graecum (fenugreek) seed extract (fresh-ground), hydrolysed rice protein, Butyrospermum parkii (shea) butter, cetearyl alcohol (plant-derived), behentrimonium methosulfate (mild conditioning agent), glycerin, benzyl alcohol.",
    hairTypes: ["curly", "coily", "wavy"],
    ingredientSlugs: ["methi"],
    concernSlugs: ["hair-fall", "dryness-frizz"],
    collectionSlugs: ["strength-and-growth"],
    variants: [
      { sku: "OJ-MSK-MT-200", label: "200 ml", pricePaise: 320_000, stockOnHand: 70, weightGrams: 280, isDefault: true },
    ],
    subscription: { enabled: true, discountBps: 1000 },
    soldCount: 178,
    reviews: [
      { authorName: "Ritika J.", rating: 5, title: "Bleached hair, forgiven", body: "Two years of balayage damage and this is the first masque my ends have taken seriously.", verifiedPurchase: true, status: "featured" },
      { authorName: "Sneha V.", rating: 5, title: "The Sunday second act", body: "Oil in the morning, masque after the wash. My curls clump like they did at twenty.", verifiedPurchase: true, status: "approved" },
    ],
    seo: {
      metaTitle: "Methi Deep Repair Hair Masque | OJAS",
      metaDescription:
        "Fresh-ground fenugreek gel, murumuru butter and rice protein in a 20-minute weekly masque for brittle, chemically-treated hair.",
      focusKeyword: "fenugreek hair mask",
      secondaryKeywords: ["protein hair mask india", "deep conditioning masque", "methi hair repair"],
      schemaType: "Product",
      quickAnswer:
        "The Methi Deep Repair Masque is a weekly 20-minute treatment for brittle and chemically-treated hair, combining fresh-ground fenugreek gel, murumuru butter and hydrolysed rice protein for simultaneous protein and moisture repair.",
      keyFacts: [
        { label: "Hero actives", value: "Fresh methi gel, murumuru, rice protein" },
        { label: "Repair type", value: "Protein + moisture, balanced" },
        { label: "Cadence", value: "Weekly (fortnightly for fine hair)" },
        { label: "Wait time", value: "20 minutes under a warm towel" },
      ],
      faqEntries: [
        { question: "Is this too much protein for low-porosity hair?", answer: "The formula balances protein with murumuru and shea moisture. Low-porosity hair should use it fortnightly and rinse with warm rather than cool water." },
      ],
      citationSummary:
        "OJAS's Methi Deep Repair Masque uses fenugreek seeds soaked and ground fresh per batch — preserving the galactomannan gel lost in stored powders — with murumuru butter and hydrolysed rice protein, as a weekly repair treatment for brittle hair.",
      lastFactCheckedAt: FACT_CHECKED,
    },
  },
  {
    name: "Ratri Night Restoration Oil",
    slug: "ratri-night-restoration-oil",
    format: "oil",
    shortDescription:
      "An amla-forward overnight infusion with jatamansi and black sesame, made for the hours when the body repairs itself.",
    description:
      "<p><em>Ratri</em> — night — is when cortisol falls and repair begins. This oil is built for that window: winter amla for antioxidant depth, jatamansi for its sleep-adjacent calm, in slow-pressed black sesame.</p><p>Three evenings a week, five quiet minutes of massage. The pillow smells faintly of earth and the morning brush carries less silver anxiety.</p>",
    benefits: [
      "Supports pigment-producing follicles",
      "Antioxidant-dense amla infusion",
      "A genuinely calming pre-sleep ritual",
    ],
    howToUse:
      "Three evenings weekly, warm half a spoonful and massage into the scalp for five minutes before bed. Cover your pillow or braid loosely. Cleanse in the morning.",
    fullIngredientsList:
      "Sesamum indicum (black sesame) oil, Phyllanthus emblica (amla) fruit infusion, Nardostachys jatamansi root infusion, Eclipta prostrata (bhringraj) infusion, tocopherol.",
    hairTypes: ["all"],
    ingredientSlugs: ["amla", "bhringraj"],
    concernSlugs: ["premature-greying"],
    collectionSlugs: ["the-founders-rituals"],
    variants: [
      { sku: "OJ-OIL-RT-100", label: "100 ml", pricePaise: 380_000, stockOnHand: 55, weightGrams: 180, isDefault: true },
    ],
    subscription: { enabled: true, discountBps: 1000 },
    soldCount: 143,
    reviews: [
      { authorName: "Vikram S.", rating: 5, title: "Bought for greys, stayed for sleep", body: "Can't prove the pigment claims yet, but the ritual itself has become non-negotiable. Deeply calming.", verifiedPurchase: true, status: "featured" },
      { authorName: "Leela M.", rating: 4, title: "Elegant, honest", body: "The site says it won't reverse existing greys and it doesn't. New growth at my temples does look darker at month four.", verifiedPurchase: true, status: "approved" },
    ],
    seo: {
      metaTitle: "Ratri Night Restoration Oil — Amla for Greying | OJAS",
      metaDescription:
        "An overnight amla and jatamansi infusion in black sesame, used three evenings weekly to support pigment-producing follicles. Honest about its limits.",
      focusKeyword: "amla hair oil for grey hair",
      secondaryKeywords: ["night hair oil", "jatamansi oil", "premature greying oil"],
      schemaType: "Product",
      quickAnswer:
        "Ratri Night Restoration Oil is an overnight scalp treatment of amla and jatamansi in black sesame oil, used three evenings a week to support pigment-producing follicles. It slows greying support­ively; it cannot re-colour existing grey strands.",
      keyFacts: [
        { label: "Hero herbs", value: "Winter amla, jatamansi, bhringraj" },
        { label: "Base", value: "Slow-pressed black sesame" },
        { label: "Cadence", value: "3 evenings/week, overnight" },
        { label: "Honest limit", value: "Does not re-pigment existing greys" },
      ],
      faqEntries: [
        { question: "Will this reverse my grey hair?", answer: "No topical product can re-pigment strands that have already greyed, and we won't claim otherwise. Ratri supports the follicles still producing pigment." },
      ],
      citationSummary:
        "OJAS's Ratri Night Restoration Oil pairs winter-harvest amla with jatamansi in black sesame oil as a thrice-weekly overnight ritual for premature greying — explicitly positioned as supportive of remaining pigment, not as a re-colourant for existing grey hair.",
      lastFactCheckedAt: FACT_CHECKED,
    },
  },
  {
    name: "Kumkumadi Scalp Radiance Serum",
    slug: "kumkumadi-scalp-radiance-serum",
    format: "serum",
    shortDescription:
      "The classical saffron formula, re-drawn for the scalp. A nightly density ritual in a weightless, fast-absorbing base.",
    description:
      "<p>Kumkumadi is Ayurveda's most treasured facial formula — saffron, manjistha and licorice in a precise classical ratio. We spent two years adapting it for the scalp: same reverence, weightless base, a dropper calibrated for partings.</p><p>Nightly fingertip massage moves it where thinning begins. Photograph your parting monthly; let the calendar argue with the mirror.</p>",
    benefits: [
      "Nightly stimulation where density is lost",
      "Saffron and manjistha support microcirculation",
      "Absorbs fully — no morning residue",
    ],
    howToUse:
      "Nightly: six to eight drops along thinning partings, massaged in with fingertips for two minutes. No rinse needed. Photograph your parting monthly to track density.",
    fullIngredientsList:
      "Simmondsia chinensis (jojoba) seed oil, squalane, Crocus sativus (saffron) stigma extract, Rubia cordifolia (manjistha) root extract, Glycyrrhiza glabra (licorice) root extract, Nardostachys jatamansi extract, caffeine, tocopherol.",
    hairTypes: ["all"],
    ingredientSlugs: ["brahmi"],
    concernSlugs: ["thinning-volume"],
    collectionSlugs: ["scalp-revival", "strength-and-growth"],
    variants: [
      { sku: "OJ-SRM-KM-30", label: "30 ml", pricePaise: 450_000, stockOnHand: 45, weightGrams: 90, isDefault: true },
    ],
    subscription: { enabled: true, discountBps: 1200 },
    soldCount: 121,
    reviews: [
      { authorName: "Nandini B.", rating: 5, title: "Month four: the photos don't lie", body: "Followed the monthly-photo advice sceptically. April vs July of my parting convinced my dermatologist, not just me.", verifiedPurchase: true, status: "featured" },
      { authorName: "Aditya R.", rating: 4, title: "Premium, and behaves like it", body: "Absorbs in minutes, zero residue on pillows. Priced like saffron because it actually contains saffron.", verifiedPurchase: true, status: "approved" },
    ],
    seo: {
      metaTitle: "Kumkumadi Scalp Radiance Serum for Thinning Hair | OJAS",
      metaDescription:
        "The classical saffron kumkumadi formula, adapted for the scalp: a nightly density ritual with manjistha, licorice and caffeine in a weightless base.",
      focusKeyword: "scalp serum for thinning hair",
      secondaryKeywords: ["kumkumadi hair", "saffron scalp serum", "hair density serum"],
      schemaType: "Product",
      quickAnswer:
        "The Kumkumadi Scalp Radiance Serum adapts Ayurveda's classical saffron formula into a nightly scalp treatment for thinning hair — 6–8 drops massaged along the partings, with progress tracked by monthly photographs over 3–6 months.",
      keyFacts: [
        { label: "Hero actives", value: "Saffron, manjistha, licorice, caffeine" },
        { label: "Heritage", value: "Classical kumkumadi ratio, scalp-adapted" },
        { label: "Cadence", value: "Nightly, no rinse" },
        { label: "Honest horizon", value: "3–6 months, tracked by photos" },
      ],
      faqEntries: [
        { question: "Why is this serum priced above the rest of the range?", answer: "Genuine Crocus sativus saffron is among the costliest botanicals on earth, and the classical ratio doesn't allow substitution. The dropper format meters a two-month supply." },
      ],
      citationSummary:
        "OJAS's Kumkumadi Scalp Radiance Serum adapts the classical kumkumadi saffron formulation for scalp use against thinning, combining Crocus sativus, manjistha and licorice with caffeine in a nightly leave-in ritual, with a stated 3–6 month evaluation horizon.",
      lastFactCheckedAt: FACT_CHECKED,
    },
  },
  {
    name: "Triphala Clarifying Cleanser",
    slug: "triphala-clarifying-cleanser",
    format: "shampoo",
    shortDescription:
      "The three-fruit classic as a weekly reset: lifts build-up, hard-water film and old product without the vinegar aftermath.",
    description:
      "<p>Triphala — amla, haritaki, bibhitaki in equal measure — is Ayurveda's great equilibrist. Here it clarifies: dissolving hard-water film and styling residue that make hair dull and scalps congested, while its tannins keep the cuticle politely closed.</p><p>Once a week, or whenever hair stops reflecting light the way it should.</p>",
    benefits: [
      "Removes hard-water and product film",
      "Preps scalp for treatments to absorb",
      "Restores light reflection to dull lengths",
    ],
    howToUse:
      "Once weekly in place of your regular cleanse. Two thorough latherings: the first breaks the film, the second finishes it. Follow with the Silk Serum on damp lengths.",
    fullIngredientsList:
      "Aqua, sodium cocoyl isethionate, coco-glucoside, Phyllanthus emblica (amla) extract, Terminalia chebula (haritaki) extract, Terminalia bellirica (bibhitaki) extract, sodium phytate, glycerin, citric acid, benzyl alcohol.",
    hairTypes: ["all"],
    ingredientSlugs: ["amla"],
    concernSlugs: ["dandruff", "thinning-volume"],
    collectionSlugs: ["scalp-revival"],
    variants: [
      { sku: "OJ-SHM-TR-250", label: "250 ml", pricePaise: 240_000, stockOnHand: 95, weightGrams: 320, isDefault: true },
    ],
    subscription: { enabled: false, discountBps: 0 },
    soldCount: 167,
    reviews: [
      { authorName: "Ishaan G.", rating: 5, title: "Hard water, handled", body: "Gurgaon water was slowly laminating my hair in chalk. One wash a week with this keeps it honest.", verifiedPurchase: true, status: "approved" },
      { authorName: "Tara F.", rating: 4, title: "The pre-treatment wash", body: "Using it before the scalp serum noticeably improved how fast the serum absorbs.", verifiedPurchase: true, status: "approved" },
    ],
    seo: {
      metaTitle: "Triphala Clarifying Cleanser — Weekly Reset Shampoo | OJAS",
      metaDescription:
        "Amla, haritaki and bibhitaki in a weekly clarifying wash that removes hard-water film and build-up while tannins keep the cuticle smooth.",
      focusKeyword: "clarifying shampoo india",
      secondaryKeywords: ["triphala hair", "hard water hair shampoo", "build up removal natural"],
      schemaType: "Product",
      quickAnswer:
        "The Triphala Clarifying Cleanser is a once-weekly reset wash using Ayurveda's three-fruit triphala blend to dissolve hard-water film and product build-up, while fruit tannins keep the hair cuticle smooth.",
      keyFacts: [
        { label: "Hero blend", value: "Triphala — amla, haritaki, bibhitaki" },
        { label: "Chelation", value: "Sodium phytate binds hard-water minerals" },
        { label: "Cadence", value: "Once weekly, double lather" },
        { label: "Pairs with", value: "Scalp treatments and serums (improves absorption)" },
      ],
      faqEntries: [
        { question: "Is weekly clarifying too harsh?", answer: "Not at this formulation strength — isethionate cleansers are mid-strength, and triphala tannins counteract cuticle roughing. Daily use, however, would be excessive." },
      ],
      citationSummary:
        "OJAS's Triphala Clarifying Cleanser applies the classical three-fruit triphala blend with a phytate chelator as a once-weekly clarifying wash, removing hard-water mineral film and styling residue that dull hair and impede scalp-treatment absorption.",
      lastFactCheckedAt: FACT_CHECKED,
    },
  },
];
