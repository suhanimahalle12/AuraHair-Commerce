import type { Metadata } from "next";
import { getConcerns } from "@/lib/catalog";
import { PageHero } from "@/components/layout/PageHero";
import { RitualQuiz } from "@/components/ritual/RitualQuiz";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "The Ritual — Your Personalised Regimen | OJAS",
  description:
    "Three questions, one composed ritual: a personalised Ayurvedic hair regimen you can add to cart in a single click.",
};

export default async function RitualPage() {
  const concerns = await getConcerns();

  return (
    <div className="mx-auto max-w-6xl px-6 py-14">
      <PageHero
        eyebrow="The Ritual"
        title="Three questions. One composed ritual."
        intro="Answer honestly and the atelier composes your regimen — the right formulas, in the right order, added to your cart in one click."
      />
      <RitualQuiz concerns={concerns.map((c) => ({ title: c.title, slug: c.slug }))} />
    </div>
  );
}
