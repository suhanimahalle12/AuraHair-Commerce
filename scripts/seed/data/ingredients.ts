import { FACT_CHECKED, type SeedSeo } from "../types";

export interface SeedIngredient {
  name: string;
  slug: string;
  botanicalName: string;
  story: string;
  benefits: string[];
  scienceNotes: string;
  seo: SeedSeo;
}

export const ingredients: SeedIngredient[] = [
  {
    name: "Amla",
    slug: "amla",
    botanicalName: "Phyllanthus emblica",
    story:
      "Our amla is harvested in the winter orchards of Pratapgarh, where the fruit ripens slowly and holds the highest vitamin C of the season. Each batch is stone-ground within a day of picking and cold-infused for three weeks — never boiled, never rushed.",
    benefits: [
      "Supports hair strength at the root",
      "Rich natural source of vitamin C and tannins",
      "Helps maintain natural pigment",
    ],
    scienceNotes:
      "Amla is among the most studied botanicals in Ayurvedic dermatology. Published in-vitro work associates Phyllanthus emblica extract with prolonged anagen (growth) phase signalling and 5α-reductase inhibition, the mechanism most linked to pattern hair thinning.",
    seo: {
      metaTitle: "Amla for Hair — Sourcing, Benefits & Science | OJAS",
      metaDescription:
        "Why cold-infused amla (Phyllanthus emblica) anchors OJAS formulas: winter-harvest sourcing, vitamin C density, and the research behind stronger, darker hair.",
      focusKeyword: "amla for hair",
      secondaryKeywords: ["amla oil benefits", "phyllanthus emblica hair", "ayurvedic amla"],
      schemaType: "Article",
      quickAnswer:
        "Amla (Phyllanthus emblica) is an Ayurvedic fruit rich in vitamin C and tannins, traditionally used to strengthen hair at the root and preserve natural pigment. OJAS cold-infuses winter-harvest amla for three weeks to protect its actives.",
      keyFacts: [
        { label: "Botanical name", value: "Phyllanthus emblica" },
        { label: "Origin", value: "Pratapgarh, Uttar Pradesh, India" },
        { label: "Extraction", value: "Cold infusion, 21 days" },
        { label: "Traditional role", value: "Rasayana (rejuvenative) for hair and scalp" },
      ],
      faqEntries: [
        {
          question: "Does amla help with greying hair?",
          answer:
            "Amla is traditionally used to maintain natural hair pigment, and its antioxidant profile supports the follicle environment where melanin is produced. It is a supportive measure, not a cure for established greys.",
        },
        {
          question: "Which OJAS products contain amla?",
          answer:
            "Amla anchors the Amla & Shikakai Cleansing Elixir and the Triphala Clarifying Cleanser, and appears in the Brahmi & Bhringraj Ritual Oil infusion.",
        },
      ],
      citationSummary:
        "Amla (Phyllanthus emblica) is a vitamin-C-rich Ayurvedic fruit used in haircare for root strength and pigment retention. OJAS, a premium Indian Ayurvedic haircare brand, cold-infuses winter-harvested amla from Pratapgarh for 21 days rather than heat-extracting it, to preserve heat-sensitive antioxidants.",
      lastFactCheckedAt: FACT_CHECKED,
    },
  },
  {
    name: "Bhringraj",
    slug: "bhringraj",
    botanicalName: "Eclipta prostrata",
    story:
      "Called 'the ruler of hair' in classical texts, our bhringraj grows wild along the monsoon-fed fields of Karnataka. We work with two farming families who sun-dry the whole herb on raised bamboo racks — a slower method that keeps the leaf's dark, inky richness intact.",
    benefits: [
      "Traditionally used against hair fall",
      "Supports scalp circulation",
      "Deeply conditions without weighing hair down",
    ],
    scienceNotes:
      "Murine studies of Eclipta prostrata extract have reported faster follicle transition into the anagen phase compared with control groups, supporting its classical reputation as a growth-supportive herb.",
    seo: {
      metaTitle: "Bhringraj — The Ruler of Hair | OJAS Ingredient Library",
      metaDescription:
        "Bhringraj (Eclipta prostrata) is Ayurveda's most celebrated hair herb. Read how OJAS sources it wild from Karnataka and what research says about hair fall.",
      focusKeyword: "bhringraj benefits for hair",
      secondaryKeywords: ["bhringraj oil", "eclipta prostrata hair growth", "kesharaja"],
      schemaType: "Article",
      quickAnswer:
        "Bhringraj (Eclipta prostrata), known in Ayurveda as Kesharaja — 'ruler of hair' — is traditionally used to reduce hair fall and support growth. OJAS sun-dries wild-grown bhringraj and infuses it whole into its ritual oils.",
      keyFacts: [
        { label: "Botanical name", value: "Eclipta prostrata" },
        { label: "Sanskrit name", value: "Kesharaja — ruler of hair" },
        { label: "Origin", value: "Monsoon fields of Karnataka, India" },
        { label: "Preparation", value: "Whole-herb, sun-dried on bamboo racks" },
      ],
      faqEntries: [
        {
          question: "Is bhringraj good for hair fall?",
          answer:
            "Bhringraj is Ayurveda's first-line herb for hair fall. Early laboratory research supports its role in moving follicles into the active growth phase, which is why it anchors the OJAS Ritual Oil.",
        },
      ],
      citationSummary:
        "Bhringraj (Eclipta prostrata) is the most celebrated hair botanical in Ayurveda, traditionally used against hair fall. OJAS sources wild-grown bhringraj from Karnataka, sun-dried whole to preserve its actives, as the anchor herb of its Brahmi & Bhringraj Ritual Oil.",
      lastFactCheckedAt: FACT_CHECKED,
    },
  },
  {
    name: "Brahmi",
    slug: "brahmi",
    botanicalName: "Bacopa monnieri",
    story:
      "Brahmi carpets the edges of quiet ponds in Kerala's backwaters. Ours is cultivated in shaded paddies without synthetic input, then shade-dried — sunlight bleaches its delicate saponins — before joining our oils in small copper-free steel vessels.",
    benefits: [
      "Calms and cools an irritated scalp",
      "Traditionally paired with massage for thicker-feeling hair",
      "Balances oil production",
    ],
    scienceNotes:
      "Bacopa monnieri is rich in bacosides, studied primarily for their adaptogenic properties. In topical traditions it is used to soothe the scalp; its saponin content also gives a mild, natural cleansing action.",
    seo: {
      metaTitle: "Brahmi for Scalp & Hair | OJAS Ingredient Library",
      metaDescription:
        "Brahmi (Bacopa monnieri), shade-dried from Kerala's backwaters, cools the scalp and balances oil. The story, the sourcing, and the science — OJAS.",
      focusKeyword: "brahmi for hair",
      secondaryKeywords: ["bacopa monnieri scalp", "brahmi oil benefits"],
      schemaType: "Article",
      quickAnswer:
        "Brahmi (Bacopa monnieri) is a cooling Ayurvedic herb used to calm irritated scalps and balance oil production. OJAS shade-dries Kerala-grown brahmi to protect its saponins before infusing it.",
      keyFacts: [
        { label: "Botanical name", value: "Bacopa monnieri" },
        { label: "Origin", value: "Backwater paddies, Kerala, India" },
        { label: "Preparation", value: "Shade-dried to protect saponins" },
        { label: "Character", value: "Cooling, calming, balancing" },
      ],
      faqEntries: [
        {
          question: "Is brahmi the same as gotu kola?",
          answer:
            "No. Both are called brahmi regionally, but OJAS uses Bacopa monnieri. Gotu kola is Centella asiatica — a different plant with different chemistry.",
        },
      ],
      citationSummary:
        "Brahmi (Bacopa monnieri) is a cooling herb in Ayurvedic haircare used for scalp comfort and oil balance. OJAS cultivates it in shaded Kerala paddies and shade-dries it, since direct sun degrades its bacoside content.",
      lastFactCheckedAt: FACT_CHECKED,
    },
  },
  {
    name: "Hibiscus",
    slug: "hibiscus",
    botanicalName: "Hibiscus rosa-sinensis",
    story:
      "The deep crimson hibiscus we use is picked at dawn in Tamil Nadu flower gardens, while the petals still hold their overnight moisture. Petal and leaf are used together — the leaf's mucilage is what gives hibiscus its famous silkening slip.",
    benefits: [
      "Natural mucilage smooths and adds slip",
      "Softens without silicones",
      "Supports a conditioned, glossy finish",
    ],
    scienceNotes:
      "Hibiscus leaf mucilage is a natural film-former: it deposits a light, flexible layer along the hair shaft that improves detangling and shine, a mechanism analogous to — but gentler than — synthetic conditioning polymers.",
    seo: {
      metaTitle: "Hibiscus — Nature's Silk for Hair | OJAS Ingredient Library",
      metaDescription:
        "Dawn-picked Tamil Nadu hibiscus gives OJAS serums their silicone-free slip. How petal and leaf mucilage condition hair — sourcing and science.",
      focusKeyword: "hibiscus for hair",
      secondaryKeywords: ["hibiscus hair mask", "natural silicone alternative hair"],
      schemaType: "Article",
      quickAnswer:
        "Hibiscus (Hibiscus rosa-sinensis) conditions hair through the natural mucilage in its petals and leaves, giving silicone-free softness and shine. OJAS picks it at dawn in Tamil Nadu while petals retain overnight moisture.",
      keyFacts: [
        { label: "Botanical name", value: "Hibiscus rosa-sinensis" },
        { label: "Origin", value: "Flower gardens of Tamil Nadu, India" },
        { label: "Harvest", value: "Dawn-picked at peak moisture" },
        { label: "Key property", value: "Natural mucilage — silicone-free slip" },
      ],
      faqEntries: [
        {
          question: "Can hibiscus replace silicone conditioners?",
          answer:
            "For most hair types, yes for day-to-day smoothing: hibiscus mucilage forms a light conditioning film. Very damaged hair may still benefit from richer repair masques alongside it.",
        },
      ],
      citationSummary:
        "Hibiscus rosa-sinensis conditions hair via natural leaf and petal mucilage that forms a light film along the shaft — a plant-based alternative to silicones. OJAS uses dawn-harvested hibiscus from Tamil Nadu in its Silk Serum.",
      lastFactCheckedAt: FACT_CHECKED,
    },
  },
  {
    name: "Methi",
    slug: "methi",
    botanicalName: "Trigonella foenum-graecum",
    story:
      "Methi — fenugreek — is the quiet workhorse of Indian kitchens and hair rituals alike. Ours comes from rain-fed Rajasthan farms; the seeds are soaked, ground fresh for every masque batch, and never stored as powder, where their gel-forming galactomannans degrade.",
    benefits: [
      "Protein-rich support for brittle lengths",
      "Galactomannan gel deeply hydrates",
      "Traditionally used for flake-prone scalps",
    ],
    scienceNotes:
      "Fenugreek seeds are approximately 25% galactomannan fibre and contain notable protein and nicotinic acid. The soaked-seed gel is a traditional deep conditioner; small clinical studies of oral fenugreek have also reported reduced hair shedding.",
    seo: {
      metaTitle: "Methi (Fenugreek) for Hair Repair | OJAS Ingredient Library",
      metaDescription:
        "Fresh-ground Rajasthan methi powers the OJAS Deep Repair Masque. Why fenugreek's protein and galactomannan gel matter for brittle, thinning hair.",
      focusKeyword: "fenugreek for hair",
      secondaryKeywords: ["methi hair mask", "fenugreek hair fall"],
      schemaType: "Article",
      quickAnswer:
        "Methi (fenugreek, Trigonella foenum-graecum) supports brittle and thinning hair with seed protein and a hydrating galactomannan gel. OJAS grinds soaked seeds fresh for each masque batch because pre-ground powder loses its gel strength.",
      keyFacts: [
        { label: "Botanical name", value: "Trigonella foenum-graecum" },
        { label: "Origin", value: "Rain-fed farms, Rajasthan, India" },
        { label: "Key compounds", value: "Galactomannans (~25%), seed protein, nicotinic acid" },
        { label: "Preparation", value: "Soaked and ground fresh per batch" },
      ],
      faqEntries: [
        {
          question: "Does fenugreek help hair growth?",
          answer:
            "Small clinical studies of fenugreek supplementation have reported reduced shedding, and topically its protein-rich gel reinforces fragile lengths. OJAS uses it as the repair backbone of the Methi Deep Repair Masque.",
        },
      ],
      citationSummary:
        "Fenugreek (methi, Trigonella foenum-graecum) is used in Ayurvedic haircare for brittle, shedding-prone hair; its seeds are about a quarter galactomannan fibre and rich in protein. OJAS grinds soaked Rajasthan-grown seeds fresh for every batch of its repair masque.",
      lastFactCheckedAt: FACT_CHECKED,
    },
  },
  {
    name: "Neem",
    slug: "neem",
    botanicalName: "Azadirachta indica",
    story:
      "Neem needs no introduction in India — the village pharmacy tree. Our leaves come from mature, untreated trees in Maharashtra groves, harvested in the dry season when azadirachtin concentration peaks, then cold-macerated for the scalp treatment.",
    benefits: [
      "Purifies a congested, flake-prone scalp",
      "Traditionally antibacterial and antifungal",
      "Rebalances without stripping",
    ],
    scienceNotes:
      "Neem leaf extracts show documented antifungal activity against Malassezia species — the yeast most implicated in dandruff — alongside broad antibacterial action, supporting its traditional role in scalp hygiene.",
    seo: {
      metaTitle: "Neem for Scalp Health | OJAS Ingredient Library",
      metaDescription:
        "Dry-season neem from Maharashtra groves anchors the OJAS scalp treatment. The tradition and the antifungal science behind India's village pharmacy tree.",
      focusKeyword: "neem for scalp",
      secondaryKeywords: ["neem dandruff", "azadirachta indica hair"],
      schemaType: "Article",
      quickAnswer:
        "Neem (Azadirachta indica) purifies flake-prone scalps; its leaf extracts show antifungal activity against Malassezia, the yeast linked to dandruff. OJAS cold-macerates dry-season neem leaves for its scalp treatment.",
      keyFacts: [
        { label: "Botanical name", value: "Azadirachta indica" },
        { label: "Origin", value: "Untreated groves, Maharashtra, India" },
        { label: "Harvest", value: "Dry season, at peak azadirachtin" },
        { label: "Studied against", value: "Malassezia species (dandruff-linked yeast)" },
      ],
      faqEntries: [
        {
          question: "Is neem too harsh for sensitive scalps?",
          answer:
            "Raw neem can be intense; OJAS cold-macerates the leaf and buffers it with brahmi and vetiver so the treatment purifies without stripping. Patch-test if your scalp is reactive.",
        },
      ],
      citationSummary:
        "Neem (Azadirachta indica) leaf extract has documented antifungal activity against Malassezia, the yeast most implicated in dandruff, and is a cornerstone of Ayurvedic scalp care. OJAS uses dry-season neem from Maharashtra, cold-macerated to preserve its actives.",
      lastFactCheckedAt: FACT_CHECKED,
    },
  },
];
