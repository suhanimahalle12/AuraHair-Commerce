"use client";

import { useState } from "react";
import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import { BottleIllustration } from "@/components/ui/BottleIllustration";

export interface GalleryImage {
  url: string;
  alt: string;
}

const FORMAT_ACCENTS: Record<string, string> = {
  oil: "#4A3E31",
  shampoo: "#8C7A62",
  serum: "#B69A68",
  "scalp-treatment": "#6B5A45",
  "hair-mask": "#3E342A",
};

export function Gallery({
  images,
  productName,
  accent,
}: {
  images: GalleryImage[];
  productName: string;
  /** Product format key — used for bottle illustration accent color */
  accent?: string;
}) {
  const [index, setIndex] = useState(0);
  const [hasInteracted, setHasInteracted] = useState(false);
  const reducedMotion = useReducedMotion();
  const current = images[index] ?? images[0];
  const accentColor = (accent && FORMAT_ACCENTS[accent]) || "#302820";

  return (
    <div className="flex flex-col gap-4">
      {/* Main image / bottle illustration */}
      <div className="relative aspect-[4/5] overflow-hidden rounded-[2px] bg-gradient-to-b from-oj-pearl to-[#EFE7DA] ring-1 ring-oj-taupe/25">
        {/* Radial shadow bottom vignette */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[1]"
          style={{
            background:
              "radial-gradient(120% 80% at 50% 120%, rgba(48,40,32,0.08), transparent 62%)",
          }}
        />

        {current ? (
          /* Real product photo */
          <motion.div
            key={current.url}
            initial={reducedMotion || !hasInteracted ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
            className="absolute inset-0 z-[2]"
          >
            <Image
              src={current.url}
              alt={current.alt || productName}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover transition-transform duration-[1200ms] ease-[cubic-bezier(.16,.84,.44,1)] hover:scale-[1.05]"
            />
          </motion.div>
        ) : (
          /* CSS bottle illustration fallback for PDP */
          <div className="absolute inset-0 z-[2] flex items-end justify-center pb-[9%]">
            <BottleIllustration
              accent={accentColor}
              nameDisplay={productName.split(" ")[0] ?? productName}
              subtitleDisplay={productName}
              size="md"
            />
          </div>
        )}

        {/* 360° zoom hint when photo present */}
        {current ? (
          <div className="absolute left-5 top-5 z-[3] font-body text-[9.5px] uppercase tracking-[0.3em] text-oj-muted">
            [ 360° · zoom on hover ]
          </div>
        ) : null}
      </div>

      {/* Thumbnails */}
      {images.length > 1 ? (
        <div className="grid grid-cols-4 gap-3" role="tablist" aria-label="Product images">
          {images.slice(0, 4).map((img, i) => (
            <button
              key={img.url}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={`Image ${i + 1}`}
              onClick={() => {
                setHasInteracted(true);
                setIndex(i);
              }}
              className={`relative aspect-square overflow-hidden rounded-[2px] border transition-all duration-300 ${
                i === index
                  ? "border-oj-forest"
                  : "border-oj-taupe/30 opacity-80 hover:border-oj-taupe hover:opacity-100"
              }`}
            >
              <Image src={img.url} alt="" fill sizes="100px" className="object-cover" />
            </button>
          ))}
        </div>
      ) : (
        /* Show placeholder gradient thumbnails when only 1 or no image */
        <div className="grid grid-cols-4 gap-3">
          {[
            "linear-gradient(150deg,#EFE7DA,#E2D5C1)",
            "linear-gradient(150deg,#FCFAF6,#E9DFD0)",
            "linear-gradient(150deg,#E9DFD0,#D8CAB3)",
            "linear-gradient(150deg,#EFE7DA,#D3C5B0)",
          ].map((bg, i) => (
            <div
              key={i}
              className={`aspect-square rounded-[2px] ${i === 0 ? "border border-oj-forest/60" : "border border-oj-taupe/30"}`}
              style={{ background: bg }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
