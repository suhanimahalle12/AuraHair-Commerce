import type { Metadata } from "next";
import { getFaqs } from "@/lib/catalog";
import { PageHero } from "@/components/layout/PageHero";
import { FaqView } from "@/components/faq/FaqView";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "FAQ | OJAS",
  description: "Shipping, ingredients, rituals and returns — answered plainly.",
};

export default async function FaqPage() {
  const faqs = await getFaqs();

  return (
    <div className="mx-auto max-w-5xl px-6 sm:px-8 py-[clamp(56px,8vw,112px)]">
      <PageHero
        eyebrow="FAQ"
        title="Asked often, answered plainly"
        intro="If it isn't here, write to us — a human answers within one business day."
      />
      <FaqView
        faqs={faqs.map((f) => ({ question: f.question, answer: f.answer, category: f.category }))}
      />
    </div>
  );
}
