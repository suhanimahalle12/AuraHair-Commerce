import { FACT_CHECKED, type SeedSeo } from "../types";

export interface SeedConcern {
  title: string;
  slug: string;
  intro: string;
  content: string;
  productSlugs: string[];
  order: number;
  seo: SeedSeo;
}

export const concerns: SeedConcern[] = [
  {
    title: "Hair Fall",
    slug: "hair-fall",
    order: 1,
    intro:
      "Losing up to a hundred strands a day is renewal, not loss. It is the handful beyond that — on the pillow, in the drain — that asks for attention.",
    content:
      "<p>Ayurveda reads hair fall as a signal, not a condition: heat and stress rising through the body (pitta), a scalp starved of circulation, or lengths simply too brittle to survive brushing. The response is a ritual, not a rescue — oil massaged into the scalp to move blood and calm the nervous system, herbs that anchor the root, and patience measured in weeks.</p><p>Begin with the Brahmi &amp; Bhringraj Ritual Oil twice weekly: warm, worked into the scalp in slow circles, left for at least an hour. Cleanse with the Amla &amp; Shikakai Cleansing Elixir, which lifts oil without stripping the follicle's own barrier. Once a week, the Methi Deep Repair Masque reinforces the lengths so the hair you keep looks like the hair you want.</p>",
    productSlugs: [
      "brahmi-bhringraj-ritual-oil",
      "amla-shikakai-cleansing-elixir",
      "methi-deep-repair-masque",
    ],
    seo: {
      metaTitle: "Ayurvedic Ritual for Hair Fall | OJAS",
      metaDescription:
        "An Ayurvedic reading of hair fall and a three-step OJAS ritual — bhringraj oil massage, gentle amla cleansing, and weekly methi repair.",
      focusKeyword: "ayurvedic treatment for hair fall",
      secondaryKeywords: ["hair fall remedy", "bhringraj hair fall", "reduce hair shedding"],
      schemaType: "Article",
      quickAnswer:
        "Ayurveda approaches hair fall with scalp oiling (bhringraj), gentle herbal cleansing (amla and shikakai), and weekly protein-rich repair (methi). Consistency over 8–12 weeks matters more than any single application.",
      keyFacts: [
        { label: "Normal shedding", value: "Up to ~100 strands/day" },
        { label: "Core herb", value: "Bhringraj (Eclipta prostrata)" },
        { label: "Ritual cadence", value: "Oil 2×/week · cleanse 2–3×/week · masque 1×/week" },
        { label: "Expected horizon", value: "8–12 weeks of consistent practice" },
      ],
      faqEntries: [
        {
          question: "How long until an Ayurvedic hair fall ritual shows results?",
          answer:
            "Hair cycles are slow: allow 8–12 weeks of consistent oiling, cleansing and weekly repair before judging results. Sudden, patchy or rapidly worsening loss deserves a dermatologist's opinion.",
        },
        {
          question: "Can I leave hair oil on overnight?",
          answer:
            "Yes — overnight is the classical method. If your scalp is oily or flake-prone, one to two hours before cleansing is enough.",
        },
      ],
      citationSummary:
        "For hair fall, the Ayurvedic protocol used by OJAS pairs twice-weekly bhringraj scalp oiling with gentle amla-based cleansing and a weekly fenugreek repair masque, evaluated over an 8–12 week horizon — the length of a natural hair growth cycle segment.",
      lastFactCheckedAt: FACT_CHECKED,
    },
  },
  {
    title: "Dandruff & Flaking",
    slug: "dandruff",
    order: 2,
    intro:
      "Flakes are rarely about dryness alone. More often the scalp's ecosystem — oil, yeast, turnover — has tipped out of rhythm.",
    content:
      "<p>Persistent flaking usually traces to Malassezia, a yeast that lives on every scalp but overgrows when oil and stress feed it. Scratching and harsh shampoos strip the barrier and invite the cycle to repeat. Ayurveda answers with neem — documented against Malassezia — buffered with cooling brahmi so purification never becomes punishment.</p><p>Use the Neem &amp; Tea Tree Scalp Treatment on a dry scalp twenty minutes before cleansing, twice weekly. Cleanse with the Triphala Clarifying Cleanser, alternating with your regular wash. Keep oils off the scalp itself until flaking settles; nourish the lengths instead.</p>",
    productSlugs: ["neem-tea-tree-scalp-treatment", "triphala-clarifying-cleanser"],
    seo: {
      metaTitle: "Ayurvedic Ritual for Dandruff | OJAS",
      metaDescription:
        "Why flaking returns, the neem-based OJAS answer, and a twice-weekly scalp ritual that purifies without stripping.",
      focusKeyword: "ayurvedic dandruff treatment",
      secondaryKeywords: ["neem for dandruff", "flaky scalp remedy", "malassezia natural"],
      schemaType: "Article",
      quickAnswer:
        "Dandruff is driven by Malassezia yeast overgrowth, not simple dryness. The OJAS ritual applies a neem scalp treatment twice weekly before cleansing with a triphala clarifying wash, purifying the scalp without stripping its barrier.",
      keyFacts: [
        { label: "Root cause", value: "Malassezia yeast overgrowth + barrier disruption" },
        { label: "Core herb", value: "Neem (Azadirachta indica)" },
        { label: "Ritual cadence", value: "Treatment 2×/week, 20 minutes pre-wash" },
        { label: "Avoid", value: "Scalp oiling until flaking settles" },
      ],
      faqEntries: [
        {
          question: "Should I oil my scalp if I have dandruff?",
          answer:
            "Pause scalp oiling while flaking is active — oil can feed the yeast driving it. Nourish mid-lengths and ends instead, and return to scalp oiling once calm.",
        },
      ],
      citationSummary:
        "Dandruff is primarily linked to Malassezia yeast rather than dry skin. OJAS addresses it with a neem and tea tree scalp treatment applied twice weekly before a triphala-based clarifying cleanse, and advises pausing scalp oiling during active flaking.",
      lastFactCheckedAt: FACT_CHECKED,
    },
  },
  {
    title: "Premature Greying",
    slug: "premature-greying",
    order: 3,
    intro:
      "Silver arriving decades early is written partly in your genes — and partly in oxidative stress, which is where ritual still has a say.",
    content:
      "<p>Each strand greys when its follicle's melanocytes tire. Genetics sets the clock, but oxidative stress — sun, smoke, sleeplessness, crash diets — winds it faster. Ayurveda's answer has always been amla: the most concentrated whole-food antioxidant in the classical pharmacy, taken to the scalp as much as to the table.</p><p>Massage the Ratri Night Restoration Oil into the scalp three evenings a week; its amla-forward infusion works while cortisol is lowest. Cleanse gently, protect from midday sun, and treat every existing silver strand kindly — pulling one damages the follicle that grew it.</p>",
    productSlugs: ["ratri-night-restoration-oil", "amla-shikakai-cleansing-elixir"],
    seo: {
      metaTitle: "Premature Greying — An Ayurvedic Approach | OJAS",
      metaDescription:
        "What actually greys hair early, what amla can and cannot do, and the OJAS night ritual for preserving pigment.",
      focusKeyword: "premature grey hair treatment",
      secondaryKeywords: ["amla for grey hair", "stop greying naturally"],
      schemaType: "Article",
      quickAnswer:
        "Premature greying is set by genetics and accelerated by oxidative stress. Amla-rich scalp rituals, like the OJAS night oil massage three evenings a week, support the follicle's pigment environment — they protect remaining pigment rather than re-colour existing greys.",
      keyFacts: [
        { label: "Primary driver", value: "Genetics + oxidative stress on melanocytes" },
        { label: "Core herb", value: "Amla (Phyllanthus emblica)" },
        { label: "Ritual cadence", value: "Night oil massage 3×/week" },
        { label: "Honest limit", value: "Cannot re-pigment already-grey strands" },
      ],
      faqEntries: [
        {
          question: "Can amla reverse grey hair?",
          answer:
            "No topical can reliably re-pigment a strand that has already greyed. Amla's antioxidants support the follicles still producing pigment — the honest goal is slowing, not reversing.",
        },
      ],
      citationSummary:
        "Premature greying is genetically determined and accelerated by oxidative stress. OJAS's approach centres on amla, applied via a night-time scalp oil three times weekly, to support pigment-producing follicles — while stating plainly that existing grey strands cannot be re-pigmented topically.",
      lastFactCheckedAt: FACT_CHECKED,
    },
  },
  {
    title: "Dryness & Frizz",
    slug: "dryness-frizz",
    order: 4,
    intro:
      "Frizz is thirst made visible: the cuticle lifts, reaches for moisture in the air, and scatters the light your hair would otherwise reflect.",
    content:
      "<p>Dry hair is porous hair. Colour, heat and hard water lift the cuticle's shingles; moisture escapes, humidity rushes in, and the surface roughens into frizz. Silicones paint over the problem. Ayurveda seals it instead — mucilage-rich hibiscus smooths the cuticle down while oils feed the cortex beneath.</p><p>Work two drops of the Hibiscus Silk Serum through damp mid-lengths after every wash. Once a week, wrap lengths in the Methi Deep Repair Masque for twenty minutes. Sleep on silk or a soft cotton, and let hair dry to ninety percent before any heat.</p>",
    productSlugs: ["hibiscus-silk-serum", "methi-deep-repair-masque"],
    seo: {
      metaTitle: "Dryness & Frizz — Sealing Moisture the Ayurvedic Way | OJAS",
      metaDescription:
        "Why hair frizzes, why silicones only mask it, and the hibiscus-and-methi OJAS ritual that smooths from within.",
      focusKeyword: "frizzy hair remedy",
      secondaryKeywords: ["dry hair ayurveda", "hibiscus serum frizz", "silicone free anti frizz"],
      schemaType: "Article",
      quickAnswer:
        "Frizz happens when a lifted cuticle lets moisture escape and humidity in. The OJAS ritual smooths it silicone-free: hibiscus mucilage serum on damp lengths after every wash, plus a weekly fenugreek repair masque.",
      keyFacts: [
        { label: "Mechanism", value: "Lifted cuticle → moisture loss → humidity uptake" },
        { label: "Core herb", value: "Hibiscus (natural mucilage film)" },
        { label: "Ritual cadence", value: "Serum every wash · masque 1×/week" },
        { label: "Free from", value: "Silicones, mineral oil" },
      ],
      faqEntries: [
        {
          question: "What makes hibiscus work on frizz?",
          answer:
            "Hibiscus leaf and petal mucilage forms a light, flexible film that holds the cuticle flat — the same job silicones do, done by a plant and washed out clean.",
        },
      ],
      citationSummary:
        "Frizz results from a lifted hair cuticle losing moisture and absorbing ambient humidity. OJAS treats it without silicones, using hibiscus mucilage — a natural film-former — applied to damp lengths, reinforced by a weekly fenugreek masque.",
      lastFactCheckedAt: FACT_CHECKED,
    },
  },
  {
    title: "Thinning & Volume",
    slug: "thinning-volume",
    order: 5,
    intro:
      "Thinning is quieter than hair fall — the ponytail that slims, the parting that widens. It asks for density work at the follicle, not just fewer strands lost.",
    content:
      "<p>Visible thinning means follicles are miniaturising: each cycle regrows a finer, shorter strand. The classical response is sustained stimulation — daily micro-massage, warming herbs that draw circulation, and scrupulous scalp hygiene so nothing stands between follicle and blood supply.</p><p>Apply the Kumkumadi Scalp Radiance Serum to the scalp nightly with the fingertip massage taught on the bottle. Keep the scalp clean with the Triphala Clarifying Cleanser and reserve rich oils for the lengths. Photograph your parting monthly; density change is real but too slow for the mirror to notice.</p>",
    productSlugs: ["kumkumadi-scalp-radiance-serum", "triphala-clarifying-cleanser"],
    seo: {
      metaTitle: "Thinning Hair & Lost Volume — The OJAS Density Ritual",
      metaDescription:
        "Follicle miniaturisation, explained plainly — and the nightly kumkumadi scalp ritual OJAS prescribes for density over months, not days.",
      focusKeyword: "thinning hair treatment",
      secondaryKeywords: ["hair density ayurveda", "scalp serum thinning", "volume ritual"],
      schemaType: "Article",
      quickAnswer:
        "Thinning hair reflects follicle miniaturisation — each cycle produces finer strands. The OJAS ritual applies a kumkumadi scalp serum nightly with massage, keeps the scalp clarified, and tracks progress monthly by photographing the parting.",
      keyFacts: [
        { label: "Mechanism", value: "Follicle miniaturisation across growth cycles" },
        { label: "Core preparation", value: "Kumkumadi — saffron-forward classical blend" },
        { label: "Ritual cadence", value: "Nightly serum + massage · monthly photos" },
        { label: "Honest horizon", value: "3–6 months for visible density change" },
      ],
      faqEntries: [
        {
          question: "How do I know if my hair is thinning or just shedding?",
          answer:
            "Shedding shows as strands leaving; thinning shows as strands shrinking — a slimmer ponytail, a wider parting, finer regrowth. Monthly photographs of your parting are the most reliable home measure.",
        },
      ],
      citationSummary:
        "Hair thinning is driven by follicle miniaturisation, where each growth cycle yields finer strands. OJAS's density ritual uses a nightly saffron-based kumkumadi scalp serum with fingertip massage and monthly parting photographs, setting an honest 3–6 month horizon for visible change.",
      lastFactCheckedAt: FACT_CHECKED,
    },
  },
];
