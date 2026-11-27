"use client";

import { useState } from "react";
import { AButton, AField, AInput, ATextArea, AToggle } from "@/components/admin/kit";
import { useToast } from "@/components/ui/ToastProvider";

export default function HeroBannerPage() {
  const { toast } = useToast();
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">("desktop");
  const [saving, setSaving] = useState(false);

  const [hero, setHero] = useState({
    eyebrow: "100% AUTHENTIC AYURVEDIC FORMULAS",
    headline: "Transformative Hair Rituals Infused with Pure Botanicals",
    subheadline: "Handcrafted cold-pressed oils & herbal elixirs designed to nourish roots, restore luster, and prevent hair fall naturally.",
    primaryCtaText: "Shop Hair Rituals",
    primaryCtaUrl: "/shop",
    secondaryCtaText: "Discover Your Dosha",
    secondaryCtaUrl: "/quiz",
    desktopBg: "https://images.unsplash.com/photo-1608248597260-264639906660?auto=format&fit=crop&w=1600&q=80",
    mobileBg: "https://images.unsplash.com/photo-1608248597260-264639906660?auto=format&fit=crop&w=800&q=80",
    overlayOpacity: 45,
    active: true,
  });

  function handleSave(publish = true) {
    if (!hero.headline) {
      toast("Headline is required.", "error");
      return;
    }
    setSaving(true);
    setTimeout(() => {
      setSaving(false);
      toast(publish ? "Hero Banner published live to homepage!" : "Hero Banner draft saved.");
    }, 500);
  }

  const section = "border border-oj-forest/15 bg-white/40 p-6 flex flex-col gap-4";
  const h2 = "font-display text-xl font-500 text-oj-forest";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-500 text-oj-forest">Hero Banner Manager</h1>
          <p className="mt-1 font-body text-sm font-300 text-oj-ink/70">
            Customize the primary homepage Hero section text, background media, and call-to-action buttons.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <AButton tone="ghost" onClick={() => handleSave(false)} disabled={saving}>
            Save Draft
          </AButton>
          <AButton onClick={() => handleSave(true)} disabled={saving}>
            {saving ? "Publishing…" : "Publish Hero Banner"}
          </AButton>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Column (7 cols): Editing Form */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          <section className={section} aria-label="Hero Messaging">
            <h2 className={h2}>Hero Content &amp; Copy</h2>
            <AField label="Eyebrow Text (Small Header)">
              <AInput
                value={hero.eyebrow}
                onChange={(e) => setHero({ ...hero, eyebrow: e.target.value })}
                placeholder="e.g. 100% PURE BOTANICAL HAIRCARE"
              />
            </AField>

            <AField label="Primary Headline">
              <ATextArea
                rows={2}
                value={hero.headline}
                onChange={(e) => setHero({ ...hero, headline: e.target.value })}
                placeholder="e.g. Revitalize Your Hair With Authentic Ayurveda"
              />
            </AField>

            <AField label="Subheadline / Body Text">
              <ATextArea
                rows={3}
                value={hero.subheadline}
                onChange={(e) => setHero({ ...hero, subheadline: e.target.value })}
                placeholder="e.g. Experience handcrafted oils brewed with Bhringraj, Amla, and Coconut."
              />
            </AField>
          </section>

          <section className={section} aria-label="Call-To-Action Buttons">
            <h2 className={h2}>Call To Action (CTA) Buttons</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <AField label="Primary Button Text">
                <AInput
                  value={hero.primaryCtaText}
                  onChange={(e) => setHero({ ...hero, primaryCtaText: e.target.value })}
                />
              </AField>
              <AField label="Primary Button Link">
                <AInput
                  value={hero.primaryCtaUrl}
                  onChange={(e) => setHero({ ...hero, primaryCtaUrl: e.target.value })}
                />
              </AField>
              <AField label="Secondary Button Text (Optional)">
                <AInput
                  value={hero.secondaryCtaText}
                  onChange={(e) => setHero({ ...hero, secondaryCtaText: e.target.value })}
                />
              </AField>
              <AField label="Secondary Button Link (Optional)">
                <AInput
                  value={hero.secondaryCtaUrl}
                  onChange={(e) => setHero({ ...hero, secondaryCtaUrl: e.target.value })}
                />
              </AField>
            </div>
          </section>

          <section className={section} aria-label="Media & Background Image">
            <h2 className={h2}>Background Images &amp; Media</h2>
            <AField label="Desktop Background Image URL">
              <AInput
                value={hero.desktopBg}
                onChange={(e) => setHero({ ...hero, desktopBg: e.target.value })}
                placeholder="https://..."
              />
            </AField>

            <AField label="Mobile Background Image URL">
              <AInput
                value={hero.mobileBg}
                onChange={(e) => setHero({ ...hero, mobileBg: e.target.value })}
                placeholder="https://..."
              />
            </AField>

            {/* Drag & Drop mockup zone */}
            <div className="border-2 border-dashed border-oj-forest/20 p-6 text-center rounded bg-white/40">
              <p className="font-body text-xs text-oj-ink/75">
                Drag &amp; drop background imagery here or paste image URLs above.
              </p>
              <p className="font-body text-[11px] text-oj-dim mt-1">
                Recommended dimensions: 1920x1080px (Desktop), 800x1200px (Mobile)
              </p>
            </div>

            <div className="flex items-center justify-between pt-2">
              <AField label={`Dark Overlay Intensity (${hero.overlayOpacity}%)`}>
                <input
                  type="range"
                  min="0"
                  max="90"
                  value={hero.overlayOpacity}
                  onChange={(e) => setHero({ ...hero, overlayOpacity: Number(e.target.value) })}
                  className="w-full"
                />
              </AField>
              <AToggle
                label="Active on Homepage"
                checked={hero.active}
                onChange={(v) => setHero({ ...hero, active: v })}
              />
            </div>
          </section>
        </div>

        {/* Right Column (5 cols): Live Preview Panel */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <div className="flex items-center justify-between border border-oj-forest/15 bg-white/40 p-4">
            <h2 className="font-display text-lg font-500 text-oj-forest">Live Banner Preview</h2>
            <div className="flex items-center gap-1 rounded border border-oj-forest/20 p-1">
              <button
                type="button"
                onClick={() => setPreviewDevice("desktop")}
                className={`px-3 py-1 font-body text-xs font-600 ${
                  previewDevice === "desktop" ? "bg-oj-gold text-oj-forest-deep" : "text-oj-ink/70"
                }`}
              >
                Desktop 💻
              </button>
              <button
                type="button"
                onClick={() => setPreviewDevice("mobile")}
                className={`px-3 py-1 font-body text-xs font-600 ${
                  previewDevice === "mobile" ? "bg-oj-gold text-oj-forest-deep" : "text-oj-ink/70"
                }`}
              >
                Mobile 📱
              </button>
            </div>
          </div>

          {/* Interactive Live Hero Box */}
          <div className="sticky top-20">
            <div
              className={`relative overflow-hidden transition-all duration-300 shadow-md border border-oj-forest/20 ${
                previewDevice === "mobile" ? "max-w-[340px] mx-auto min-h-[500px]" : "w-full min-h-[440px]"
              }`}
            >
              {/* Background Image & Overlay */}
              <div
                className="absolute inset-0 bg-cover bg-center transition-all duration-300"
                style={{
                  backgroundImage: `url('${previewDevice === "mobile" ? hero.mobileBg : hero.desktopBg}')`,
                }}
              />
              <div
                className="absolute inset-0 bg-black transition-opacity"
                style={{ opacity: hero.overlayOpacity / 100 }}
              />

              {/* Foreground Content */}
              <div className="relative z-10 flex h-full flex-col justify-end p-6 text-white min-h-[440px]">
                {hero.eyebrow ? (
                  <span className="mb-2 font-body text-[10px] font-700 uppercase tracking-[0.25em] text-[var(--a-gold)]">
                    {hero.eyebrow}
                  </span>
                ) : null}

                <h2 className="font-display text-2xl font-500 leading-tight text-white sm:text-3xl">
                  {hero.headline || "Headline text preview..."}
                </h2>

                {hero.subheadline ? (
                  <p className="mt-3 font-body text-xs text-white/90 line-clamp-3">
                    {hero.subheadline}
                  </p>
                ) : null}

                <div className="mt-6 flex flex-wrap gap-3">
                  {hero.primaryCtaText ? (
                    <span className="inline-block bg-oj-gold px-5 py-2.5 font-body text-xs font-600 uppercase tracking-widest text-oj-forest-deep shadow">
                      {hero.primaryCtaText}
                    </span>
                  ) : null}
                  {hero.secondaryCtaText ? (
                    <span className="inline-block border border-white/80 bg-white/10 px-5 py-2.5 font-body text-xs font-600 uppercase tracking-widest text-white backdrop-blur-sm">
                      {hero.secondaryCtaText}
                    </span>
                  ) : null}
                </div>
              </div>
            </div>
            <p className="mt-2 text-center font-body text-[11px] text-oj-ink/60">
              Changes reflect live in real-time as you edit.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
