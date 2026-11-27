"use client";

import { useState } from "react";
import { AButton, AField, AInput, ATextArea, AToggle } from "@/components/admin/kit";
import { useToast } from "@/components/ui/ToastProvider";

export default function CmsSeoPage() {
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  const [seo, setSeo] = useState({
    siteName: "OJAS — Ayurvedic Atelier",
    metaTitle: "OJAS | Authentic Ayurvedic Hair Care & Herbal Elixirs",
    metaDescription: "Handcrafted Ayurvedic hair oils, serums, and scalp rituals made with 100% natural cold-pressed herbs, Bhringraj, and Amla for hair growth and luster.",
    keywords: "ayurvedic hair oil, organic scalp serum, bhringraj oil, hair growth ritual, cold-pressed herbal oil",
    ogImage: "https://images.unsplash.com/photo-1608248597260-264639906660?auto=format&fit=crop&w=1200&q=80",
    canonicalUrl: "https://ojas.in",
    robotsIndex: true,
    robotsFollow: true,
    googleAnalyticsId: "G-OJAS2026",
  });

  function saveSeo() {
    setSaving(true);
    setTimeout(() => {
      setSaving(false);
      toast("SEO metadata & search configuration saved!");
    }, 500);
  }

  const section = "border border-oj-forest/15 bg-white/40 p-6 flex flex-col gap-4";
  const h2 = "font-display text-xl font-500 text-oj-forest";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-500 text-oj-forest">SEO Manager</h1>
          <p className="mt-1 font-body text-sm font-300 text-oj-ink/70">
            Configure global storefront search engine metadata, OpenGraph tags, canonical links, and indexing rules.
          </p>
        </div>
        <AButton onClick={saveSeo} disabled={saving}>
          {saving ? "Saving…" : "Save SEO Settings"}
        </AButton>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Column (7 cols): Meta Configuration */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          <section className={section} aria-label="Meta Tags & Search Title">
            <h2 className={h2}>Global Search Metadata</h2>
            <AField label="Website Title">
              <AInput
                value={seo.siteName}
                onChange={(e) => setSeo({ ...seo, siteName: e.target.value })}
              />
            </AField>
            <AField label="Default Meta Title (Homepage / Fallback)">
              <AInput
                value={seo.metaTitle}
                onChange={(e) => setSeo({ ...seo, metaTitle: e.target.value })}
              />
              <p className="mt-1 text-right font-body text-[11px] text-oj-ink/60">
                {seo.metaTitle.length} / 60 characters
              </p>
            </AField>

            <AField label="Default Meta Description">
              <ATextArea
                rows={3}
                value={seo.metaDescription}
                onChange={(e) => setSeo({ ...seo, metaDescription: e.target.value })}
              />
              <p className="mt-1 text-right font-body text-[11px] text-oj-ink/60">
                {seo.metaDescription.length} / 160 characters
              </p>
            </AField>

            <AField label="Focus Keywords (Comma Separated)">
              <AInput
                value={seo.keywords}
                onChange={(e) => setSeo({ ...seo, keywords: e.target.value })}
              />
            </AField>
          </section>

          <section className={section} aria-label="Social Media & Canonical Links">
            <h2 className={h2}>OpenGraph &amp; Social Sharing</h2>
            <AField label="OpenGraph (OG) Image URL">
              <AInput
                value={seo.ogImage}
                onChange={(e) => setSeo({ ...seo, ogImage: e.target.value })}
              />
            </AField>

            <AField label="Canonical URL">
              <AInput
                value={seo.canonicalUrl}
                onChange={(e) => setSeo({ ...seo, canonicalUrl: e.target.value })}
              />
            </AField>
          </section>

          <section className={section} aria-label="Search Engine Crawling & Robots">
            <h2 className={h2}>Search Indexing &amp; Robots</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <AToggle
                label="Allow Search Engine Indexing (index)"
                checked={seo.robotsIndex}
                onChange={(v) => setSeo({ ...seo, robotsIndex: v })}
              />
              <AToggle
                label="Allow Link Following (follow)"
                checked={seo.robotsFollow}
                onChange={(v) => setSeo({ ...seo, robotsFollow: v })}
              />
            </div>

            <AField label="Google Analytics Measurement ID">
              <AInput
                value={seo.googleAnalyticsId}
                onChange={(e) => setSeo({ ...seo, googleAnalyticsId: e.target.value })}
                placeholder="G-XXXXXXXXXX"
              />
            </AField>
          </section>
        </div>

        {/* Right Column (5 cols): Live SERP & Social Previews */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          {/* Google SERP Preview Card */}
          <section className={section} aria-label="Google Search Result Preview">
            <h2 className={h2}>Google Search Result Preview</h2>
            <div className="border border-gray-200 bg-white p-4 rounded shadow-sm font-sans">
              <div className="flex items-center gap-2 text-xs text-[#202124]">
                <div className="h-4 w-4 rounded-full bg-oj-gold text-center text-[10px] font-bold text-white leading-4">
                  O
                </div>
                <span className="truncate">{seo.canonicalUrl}</span>
              </div>
              <h3 className="mt-1 text-base font-normal text-[#1a0dab] hover:underline cursor-pointer">
                {seo.metaTitle || "Meta Title Preview"}
              </h3>
              <p className="mt-1 text-xs text-[#4d5156] line-clamp-2">
                {seo.metaDescription || "Meta description snippet preview will appear here in Google search results."}
              </p>
            </div>
          </section>

          {/* Social Share Card Preview */}
          <section className={section} aria-label="Social Share Preview">
            <h2 className={h2}>Social Share Card Preview (WhatsApp / FB)</h2>
            <div className="overflow-hidden border border-gray-200 bg-white rounded shadow-sm">
              <div className="h-40 w-full bg-cover bg-center" style={{ backgroundImage: `url('${seo.ogImage}')` }} />
              <div className="p-3 bg-gray-50 border-t border-gray-100">
                <p className="text-[10px] uppercase text-gray-500 font-semibold tracking-wider">
                  {seo.canonicalUrl.replace("https://", "")}
                </p>
                <p className="font-semibold text-sm text-gray-900 truncate mt-0.5">
                  {seo.metaTitle}
                </p>
                <p className="text-xs text-gray-600 line-clamp-2 mt-0.5">
                  {seo.metaDescription}
                </p>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
