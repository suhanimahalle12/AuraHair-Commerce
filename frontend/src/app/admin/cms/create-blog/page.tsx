"use client";

import { useState } from "react";
import { AButton, AField, AInput, ATextArea, AToggle } from "@/components/admin/kit";
import { useToast } from "@/components/ui/ToastProvider";

export default function CreateBlogPage() {
  const { toast } = useToast();
  const [form, setForm] = useState({
    title: "",
    slug: "",
    category: "Ayurveda",
    author: "Dr. Ananya Sharma",
    excerpt: "",
    featuredImage: "https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80",
    body: "",
    metaTitle: "",
    metaDescription: "",
    keywords: "",
    published: true,
  });
  const [saving, setSaving] = useState(false);

  function handleTitleChange(val: string) {
    const generatedSlug = val
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)+/g, "");
    setForm((prev) => ({
      ...prev,
      title: val,
      slug: prev.slug === "" || prev.slug === generatedSlug.slice(0, -1) ? generatedSlug : prev.slug,
    }));
  }

  function handlePublish(asDraft = false) {
    if (!form.title) {
      toast("Please enter an article title.", "error");
      return;
    }
    setSaving(true);
    setTimeout(() => {
      setSaving(false);
      toast(asDraft ? "Draft saved successfully." : "Blog post published successfully!");
    }, 600);
  }

  const section = "border border-oj-forest/15 bg-white/40 p-6 flex flex-col gap-4";
  const h2 = "font-display text-xl font-500 text-oj-forest";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-500 text-oj-forest">Create Blog Post</h1>
          <p className="mt-1 font-body text-sm font-300 text-oj-ink/70">
            Write and publish new articles, haircare guides, and Ayurvedic rituals to your journal.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <AButton tone="ghost" onClick={() => handlePublish(true)} disabled={saving}>
            Save Draft
          </AButton>
          <AButton onClick={() => handlePublish(false)} disabled={saving}>
            {saving ? "Publishing…" : "Publish Post"}
          </AButton>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left 2 columns: Main Editor */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          <section className={section} aria-label="Article Main Details">
            <h2 className={h2}>Article Details</h2>
            <AField label="Article Title">
              <AInput
                value={form.title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="e.g., The Ancient Art of Kansa Wand Scalp Massage"
              />
            </AField>

            <div className="grid gap-4 sm:grid-cols-2">
              <AField label="URL Slug">
                <AInput
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  placeholder="e.g., ancient-kansa-wand-massage"
                />
              </AField>
              <AField label="Category">
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full rounded-md border border-oj-forest/20 bg-white/60 px-3 py-2 font-body text-sm text-oj-forest outline-none"
                >
                  <option value="Ayurveda">Ayurveda</option>
                  <option value="Hair Care">Hair Care</option>
                  <option value="Rituals">Rituals</option>
                  <option value="Wellness">Wellness</option>
                  <option value="Ingredients">Ingredients</option>
                </select>
              </AField>
            </div>

            <AField label="Short Excerpt / Summary">
              <ATextArea
                rows={3}
                value={form.excerpt}
                onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
                placeholder="A brief 2-sentence summary for post cards and search engine snippets..."
              />
            </AField>

            <AField label="Featured Image URL">
              <AInput
                value={form.featuredImage}
                onChange={(e) => setForm({ ...form, featuredImage: e.target.value })}
                placeholder="https://..."
              />
            </AField>
          </section>

          <section className={section} aria-label="Rich Content Body">
            <h2 className={h2}>Article Content Body</h2>
            <p className="font-body text-xs text-oj-ink/70">
              Supports Markdown formatting (`## Headings`, `**bold**`, `*italics*`, `[links](url)`).
            </p>
            <ATextArea
              rows={14}
              value={form.body}
              onChange={(e) => setForm({ ...form, body: e.target.value })}
              placeholder="Write your article body content here..."
            />
          </section>

          <section className={section} aria-label="SEO Configuration">
            <h2 className={h2}>SEO Metadata</h2>
            <div className="grid gap-4">
              <AField label="Meta Title">
                <AInput
                  value={form.metaTitle}
                  onChange={(e) => setForm({ ...form, metaTitle: e.target.value })}
                  placeholder={form.title || "SEO Meta Title"}
                />
              </AField>
              <AField label="Meta Description">
                <ATextArea
                  rows={2}
                  value={form.metaDescription}
                  onChange={(e) => setForm({ ...form, metaDescription: e.target.value })}
                  placeholder={form.excerpt || "Meta description for search engines"}
                />
              </AField>
              <AField label="Focus Keywords (comma separated)">
                <AInput
                  value={form.keywords}
                  onChange={(e) => setForm({ ...form, keywords: e.target.value })}
                  placeholder="ayurvedic haircare, scalp oil, bhringraj"
                />
              </AField>
            </div>
          </section>
        </div>

        {/* Right 1 column: Publishing Controls & Card Preview */}
        <div className="flex flex-col gap-6">
          <section className={section} aria-label="Publishing Status">
            <h2 className={h2}>Publishing Status</h2>
            <AToggle
              label="Publish Article Live"
              checked={form.published}
              onChange={(v) => setForm({ ...form, published: v })}
            />
            <AField label="Author Name">
              <AInput
                value={form.author}
                onChange={(e) => setForm({ ...form, author: e.target.value })}
              />
            </AField>
          </section>

          <section className={section} aria-label="Live Article Preview">
            <h2 className={h2}>Live Card Preview</h2>
            <div className="overflow-hidden border border-oj-forest/15 bg-white shadow-sm">
              {form.featuredImage ? (
                <div className="h-44 w-full bg-cover bg-center" style={{ backgroundImage: `url('${form.featuredImage}')` }} />
              ) : (
                <div className="flex h-44 w-full items-center justify-center bg-oj-forest/10 font-body text-xs text-oj-dim">
                  No Image
                </div>
              )}
              <div className="p-4 flex flex-col gap-2">
                <span className="font-body text-[10px] font-700 uppercase tracking-widest text-oj-gold">
                  {form.category}
                </span>
                <h3 className="font-display text-lg font-600 text-oj-forest">
                  {form.title || "Untitled Article"}
                </h3>
                <p className="font-body text-xs text-oj-ink/75 line-clamp-3">
                  {form.excerpt || "Article excerpt preview will appear here..."}
                </p>
                <div className="mt-2 flex items-center justify-between border-t border-oj-forest/10 pt-2 font-body text-[11px] text-oj-dim">
                  <span>{form.author}</span>
                  <span>Read Article →</span>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
