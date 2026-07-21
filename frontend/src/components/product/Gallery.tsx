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
  oil: "#2E4034",
  shampoo: "#5C6E5A",
  serum: "#C6A667",
  "scalp-treatment": "#4A5E48",
  "hair-mask": "#3a463e",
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
  const accentColor = (accent && FORMAT_ACCENTS[accent]) || "#1F3B2E";

  return (
    <div className="flex flex-col gap-3">
      {/* Main image / bottle illustration */}
      <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-gradient-to-br from-[#FBF8F1] to-[#EDE4D2]">
        {/* Radial shadow bottom vignette */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[1]"
          style={{
            background:
              "radial-gradient(120% 80% at 50% 120%, rgba(31,59,46,0.12), transparent 62%)",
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
              className="object-cover transition-transform duration-600 hover:scale-[1.06]"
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
          <div className="absolute left-4 top-4 z-[3] font-body text-[10px] uppercase tracking-[0.2em] text-oj-ink/40">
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
              className={`relative aspect-square overflow-hidden rounded-lg border transition-colors ${
                i === index
                  ? "border-oj-gold"
                  : "border-oj-forest/10 hover:border-oj-forest/30"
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
            "linear-gradient(150deg,#EDE4D2,#DCCFAF)",
            "linear-gradient(150deg,#FBF8F1,#e6dcc6)",
            "linear-gradient(150deg,#e6dcc6,#d4c39c)",
            "linear-gradient(150deg,#EDE4D2,#cdbf9f)",
          ].map((bg, i) => (
            <div
              key={i}
              className={`aspect-square rounded-lg ${i === 0 ? "border border-oj-gold" : "border border-oj-forest/10"}`}
              style={{ background: bg }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
