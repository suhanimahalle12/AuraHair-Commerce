"use client";

import { useState } from "react";

interface AccordionSection {
  title: string;
  body: string;
  /** Body contains rich-text HTML (from the admin editor) and should be rendered, not escaped. */
  html?: boolean;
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
          className="border-b border-oj-taupe/40 py-5 first:border-t"
        >
          <button
            type="button"
            className="group flex w-full items-center justify-between text-left"
            aria-expanded={open === i}
            onClick={() => setOpen(open === i ? null : i)}
          >
            <span className="font-display text-[21px] font-400 text-oj-forest transition-colors duration-300 group-hover:text-oj-gold-text">{s.title}</span>
            <span className="font-body text-[18px] font-300 text-oj-gold transition-transform duration-300">
              {open === i ? "−" : "+"}
            </span>
          </button>
          {open === i ? (
            s.html ? (
              <div
                className="mt-4 font-body text-[14px] font-300 leading-[1.85] text-oj-ink/80 [&_p]:m-0 [&_p+p]:mt-3 [&_strong]:font-600 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_a]:text-oj-gold-text [&_a]:underline [&_a]:underline-offset-4 [&_h2]:font-display [&_h2]:text-base [&_h2]:text-oj-forest [&_h3]:font-display [&_h3]:text-base [&_h3]:text-oj-forest"
                dangerouslySetInnerHTML={{ __html: s.body }}
              />
            ) : (
              <p className="mt-4 font-body text-[14px] font-300 leading-[1.85] text-oj-ink/80">
                {s.body}
              </p>
            )
          ) : null}
        </div>
      ))}
    </div>
  );
}
