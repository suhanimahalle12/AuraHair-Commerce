"use client";

import { useState } from "react";

/**
 * Sticky social/share rail on content pages (CLAUDE.md §3 Global).
 * Share links are plain intent URLs — no third-party scripts.
 */
export function ShareRail({ title, path }: { title: string; path: string }) {
  const [copied, setCopied] = useState(false);
  const url = `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}${path}`;
  const encodedUrl = encodeURIComponent(url);
  const encodedTitle = encodeURIComponent(title);

  const links = [
    { label: "X", href: `https://x.com/intent/post?text=${encodedTitle}&url=${encodedUrl}` },
    { label: "WA", href: `https://wa.me/?text=${encodedTitle}%20${encodedUrl}` },
    { label: "FB", href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}` },
  ];

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable (permissions) — the buttons above still work.
    }
  }

  return (
    <div
      aria-label="Share this page"
      className="fixed left-5 top-1/2 z-40 hidden -translate-y-1/2 flex-col gap-2.5 xl:flex"
    >
      <span className="mb-1 rotate-180 self-center font-body text-[9px] font-600 uppercase tracking-[0.34em] text-oj-muted [writing-mode:vertical-rl]">
        Share
      </span>
      {links.map((link) => (
        <a
          key={link.label}
          href={link.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Share on ${link.label === "WA" ? "WhatsApp" : link.label === "FB" ? "Facebook" : "X"}`}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-oj-taupe/50 bg-white font-body text-[9.5px] font-600 tracking-[0.04em] text-oj-forest transition-all duration-500 hover:border-oj-forest hover:bg-oj-forest hover:text-oj-cream"
        >
          {link.label}
        </a>
      ))}
      <button
        type="button"
        onClick={copy}
        aria-label="Copy link"
        className="flex h-9 w-9 items-center justify-center rounded-full border border-oj-taupe/50 bg-white font-body text-[10px] font-600 text-oj-forest transition-all duration-500 hover:border-oj-forest hover:bg-oj-forest hover:text-oj-cream"
      >
        {copied ? "✓" : "⧉"}
      </button>
    </div>
  );
}
