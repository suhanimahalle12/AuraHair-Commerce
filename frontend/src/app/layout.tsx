import type { Metadata } from "next";
import { Cormorant_Garamond, Manrope } from "next/font/google";
import "./globals.css";

// display "optional": both fonts are preloaded and self-hosted by next/font,
// so on normal connections they render from the first frame; on pathological
// first visits the metric-adjusted fallback stays (no mid-page swap repaint),
// which keeps LCP at first paint (CLAUDE.md §7 Core Web Vitals, DECISIONS.md).
const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500"], // 600 unused in the UI — one less file in the LCP graph
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "optional",
  adjustFontFallback: true,
});

// Manrope is a variable font: ONE file serves the whole 300–700 range (§2)
// instead of five static files — the single biggest LCP-graph saving.
const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "optional",
  adjustFontFallback: true,
});

// Static fallback metadata only. From Phase 2 onward every page generates its
// metadata server-side from its SeoAeoGeo document (CLAUDE.md §7) — no
// hardcoded per-page meta tags are permitted anywhere in the codebase.
export const metadata: Metadata = {
  title: "OJAS — Ayurvedic Atelier",
  description: "Premium, science-backed Ayurvedic haircare.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${cormorant.variable} ${manrope.variable}`}>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
