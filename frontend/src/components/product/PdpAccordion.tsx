"use client";

import { useState } from "react";

interface AccordionSection {
  title: string;
  body: string;
}

/**
 * PDP accordion — Description, How to Use, Ingredients, Shipping.
 * Matches the reference design: Cormorant title + gold ± toggle.
 */
export function PdpAccordion({ sections }: { sections: AccordionSection[] }) {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <div>
      {sections.map((s, i) => (
        <div
          key={s.title}
          className="border-b border-oj-forest/12 py-[18px]"
        >
          <button
            type="button"
            className="flex w-full items-center justify-between text-left"
            aria-expanded={open === i}
            onClick={() => setOpen(open === i ? null : i)}
          >
            <span className="font-display text-[21px] text-oj-forest">{s.title}</span>
            <span className="text-[20px] text-oj-gold transition-transform duration-300">
              {open === i ? "−" : "+"}
            </span>
          </button>
          {open === i ? (
            <p className="mt-3 font-body text-sm font-300 leading-[1.75] text-oj-ink/75">
              {s.body}
            </p>
          ) : null}
        </div>
      ))}
    </div>
  );
}
