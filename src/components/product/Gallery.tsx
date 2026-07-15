"use client";

import { useState } from "react";
import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";

export interface GalleryImage {
  url: string;
  alt: string;
}

export function Gallery({ images, productName }: { images: GalleryImage[]; productName: string }) {
  const [index, setIndex] = useState(0);
  const [hasInteracted, setHasInteracted] = useState(false);
  const reducedMotion = useReducedMotion();
  const current = images[index] ?? images[0];

  return (
    <div className="flex flex-col gap-4">
      {/* Ambient float on the product imagery (§2); transform-only, no CLS. */}
      <div className="oj-float-slow relative aspect-[4/5] overflow-hidden bg-oj-sand/40">
        {current ? (
          <motion.div
            key={current.url}
            // The FIRST image is the LCP element: it must paint in the first
            // frame (no hydration-gated fade). Cross-fade only on switches.
            initial={reducedMotion || !hasInteracted ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
            className="absolute inset-0"
          >
            <Image
              src={current.url}
              alt={current.alt || productName}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </motion.div>
        ) : null}
      </div>
      {images.length > 1 ? (
        <div className="flex gap-3" role="tablist" aria-label="Product images">
          {images.map((img, i) => (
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
              className={`relative h-20 w-16 overflow-hidden border transition-colors ${
                i === index ? "border-oj-gold" : "border-transparent hover:border-oj-forest/30"
              }`}
            >
              <Image src={img.url} alt="" fill sizes="64px" className="object-cover" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
