import type { Metadata } from "next";
import { Cormorant_Garamond, Manrope } from "next/font/google";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-manrope",
  display: "swap",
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
