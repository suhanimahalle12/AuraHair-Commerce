"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AButton,
  AField,
  AInput,
  ASelect,
  ATextArea,
  AToggle,
  TagInput,
  useAdminApi,
} from "@/components/admin/kit";
import { QuickAnswerPreview, SerpPreview, SharePreview } from "@/components/admin/seo/Previews";
import { GlobalTab } from "@/components/admin/seo/GlobalTab";
import { useToast } from "@/components/ui/ToastProvider";

/**
 * SEO / AEO / GEO Control Center (CLAUDE.md §7A) — the owner's daily home.
 * One consistent editor for every page on the site; every field writes to the
 * real SeoAeoGeo sub-document and reflects on the live storefront.
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- SEO draft editing
type Doc = Record<string, any>;

interface PageSummary {
  type: string;
  id: string;
  label: string;
  path: string;
  live: boolean;
  status: "green" | "amber" | "red";
  flags: { level: string; message: string }[];
}

const GROUP_LABELS: Record<string, string> = {
  system: "System pages",
  product: "Products",
  collection: "Collections",
  concern: "Concerns",
  ingredient: "Ingredients",
  post: "Journal",
  faq: "FAQs",
  policy: "Policies",
};

const SCHEMA_TYPES = ["Product", "Article", "CollectionPage", "FAQPage", "WebPage", "LocalBusiness", "Organization"];

const TABS = [
  { key: "basics", label: "Basics" },
  { key: "social", label: "Social" },
  { key: "ai", label: "AI Visibility" },
  { key: "structured", label: "Structured Data" },
  { key: "publish", label: "Preview & Publish" },
] as const;

const STATUS_DOT: Record<string, string> = {
  green: "bg-emerald-600",
  amber: "bg-oj-gold",
  red: "bg-red-700",
};

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export default function SeoCenterPage() {
  const api = useAdminApi();
  const { toast } = useToast();

  const [groups, setGroups] = useState<Record<string, PageSummary[]>>({});
  const [filter, setFilter] = useState("");
  const [selected, setSelected] = useState<{ type: string; id: string } | "global" | null>(null);
  const [descriptor, setDescriptor] = useState<Doc | null>(null);
  const [updatedByEmail, setUpdatedByEmail] = useState<string | null>(null);
  const [seo, setSeo] = useState<Doc>({});
  const [jsonText, setJsonText] = useState("");
  const [tab, setTab] = useState<(typeof TABS)[number]["key"]>("basics");
  const [preview, setPreview] = useState<Doc[] | null>(null);
  const [saving, setSaving] = useState(false);

  const loadTree = useCallback(async () => {
    const data = await api<{ groups: Record<string, PageSummary[]> }>("/api/admin/seo/pages");
    if (data) setGroups(data.groups);
  }, [api]);

  useEffect(() => {
    void loadTree();
  }, [loadTree]);

  async function openPage(type: string, id: string) {
    const data = await api<{ descriptor: Doc; seo: Doc; updatedByEmail: string | null }>(
      `/api/admin/seo/pages/${type}/${id}`,
    );
    if (!data) return;
    setSelected({ type, id });
    setDescriptor(data.descriptor);
    setUpdatedByEmail(data.updatedByEmail);
    setSeo(data.seo ?? {});
    setJsonText(
      data.seo?.customJsonLd && Object.keys(data.seo.customJsonLd).length > 0
        ? JSON.stringify(data.seo.customJsonLd, null, 2)
        : "",
    );
    setPreview(null);
    setTab("basics");
  }

  async function loadJsonLdPreview() {
    if (selected === "global" || !selected) return;
    const data = await api<{ graphs: Doc[] }>(
      `/api/admin/seo/pages/${selected.type}/${selected.id}/jsonld`,
    );
    if (data) setPreview(data.graphs);
  }

  function patch(p: Doc) {
    setSeo((s: Doc) => ({ ...s, ...p }));
  }

  async function save(publish: boolean) {
    if (selected === "global" || !selected) return;

    // customJsonLd is JSON-validated before save (§7A Structured Data tab).
    let customJsonLd: Doc | null | undefined = undefined;
    if (jsonText.trim() === "") customJsonLd = null;
    else {
      try {
        const parsed = JSON.parse(jsonText) as unknown;
        if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
          toast("Advanced JSON-LD must be a JSON object.", "error");
          return;
        }
        customJsonLd = parsed as Doc;
      } catch {
        toast("Advanced JSON-LD isn't valid JSON — fix it before saving.", "error");
        return;
      }
    }

    setSaving(true);
    const payload = { seo: { ...seo, customJsonLd }, publish };
    const result = await api<{ descriptor: Doc; seo: Doc; updatedByEmail: string | null }>(
      `/api/admin/seo/pages/${selected.type}/${selected.id}`,
      { method: "PUT", body: JSON.stringify(payload) },
    );
    setSaving(false);
    if (result) {
      toast(publish ? "Published — live on the storefront." : "Saved — live on the storefront.");
      setDescriptor(result.descriptor);
      setUpdatedByEmail(result.updatedByEmail);
      setSeo(result.seo ?? {});
      void loadTree();
    }
  }

  const filteredGroups = useMemo(() => {
    if (!filter.trim()) return groups;
    const q = filter.toLowerCase();
    return Object.fromEntries(
      Object.entries(groups).map(([key, items]) => [
        key,
        items.filter((i) => i.label.toLowerCase().includes(q) || i.path.includes(q)),
      ]),
    );
  }, [groups, filter]);

  const label = descriptor?.label ?? "";
  const path = descriptor?.path ?? "/";
  const inputHint = (value: string | undefined, ideal: number) =>
    `${(value ?? "").length}/${ideal} characters`;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-3xl font-500 text-oj-forest">SEO / AEO / GEO Control Center</h1>
        <p className="mt-1 font-body text-sm font-300 text-oj-ink/70">
          Search visibility, answer-engine visibility and AI citability — every page, one editor.
        </p>
      </div>

      <div className="flex flex-col gap-6 lg:flex-row">
        {/* Page picker */}
        <aside className="flex w-full shrink-0 flex-col gap-3 lg:w-72" aria-label="Page picker">
          <button
            type="button"
            onClick={() => setSelected("global")}
            className={`border px-4 py-3 text-left font-body text-[11px] font-700 uppercase tracking-[0.16em] transition-colors ${
              selected === "global"
                ? "border-oj-gold bg-oj-gold/10 text-oj-forest"
                : "border-oj-forest/20 text-oj-ink/70 hover:text-oj-gold"
            }`}
          >
            Global · robots, llms.txt, sitemap, redirects
          </button>
          <AInput type="search" placeholder="Find a page…" value={filter} onChange={(e) => setFilter(e.target.value)} />
          <div className="max-h-[70vh] overflow-y-auto border border-oj-forest/15 bg-white/40">
            {Object.entries(filteredGroups).map(([key, items]) =>
              items.length === 0 ? null : (
                <div key={key}>
                  <p className="border-b border-oj-forest/10 bg-oj-sand/30 px-4 py-2 font-body text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/60">
                    {GROUP_LABELS[key] ?? key} ({items.length})
                  </p>
                  {items.map((item) => {
                    const active =
                      selected !== "global" && selected?.type === item.type && selected?.id === item.id;
                    return (
                      <button
                        key={`${item.type}-${item.id}`}
                        type="button"
                        onClick={() => void openPage(item.type, item.id)}
                        className={`flex w-full items-center gap-2.5 px-4 py-2.5 text-left transition-colors ${
                          active ? "bg-oj-gold/10" : "hover:bg-oj-sand/30"
                        }`}
                      >
                        <span aria-label={`status ${item.status}`} className={`h-2 w-2 shrink-0 rounded-full ${STATUS_DOT[item.status]}`} />
                        <span className="min-w-0 flex-1 truncate font-body text-sm text-oj-ink">{item.label}</span>
                        {!item.live ? (
                          <span className="font-body text-[9px] font-600 uppercase text-oj-ink/40">draft</span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              ),
            )}
          </div>
        </aside>

        {/* Editor */}
        <div className="min-w-0 flex-1">
          {selected === "global" ? (
            <GlobalTab groups={groups} onChanged={() => void loadTree()} />
          ) : !selected || !descriptor ? (
            <div className="flex h-64 items-center justify-center border border-oj-forest/15 bg-white/40">
              <p className="font-body text-sm text-oj-ink/50">Pick a page to edit, or open Global.</p>
            </div>
          ) : (
            <div className="flex flex-col gap-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-500 text-oj-forest">{label}</h2>
                  <p className="font-body text-xs text-oj-ink/55">
                    {SITE_URL}
                    {path} · {descriptor.live ? "live" : "draft"}
                  </p>
                </div>
                <div className="flex gap-2">
                  <AButton tone="ghost" onClick={() => void save(false)} disabled={saving}>
                    {saving ? "Saving…" : "Save"}
                  </AButton>
                  {descriptor.canPublish && !descriptor.live ? (
                    <AButton onClick={() => void save(true)} disabled={saving}>
                      Publish
                    </AButton>
                  ) : null}
                </div>
              </div>

              <div className="flex flex-wrap gap-2" role="tablist">
                {TABS.map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    role="tab"
                    aria-selected={tab === t.key}
                    onClick={() => {
                      setTab(t.key);
                      if (t.key === "structured" || t.key === "publish") void loadJsonLdPreview();
                    }}
                    className={`border px-4 py-2.5 font-body text-[11px] font-600 uppercase tracking-[0.14em] transition-colors ${
                      tab === t.key
                        ? "border-oj-gold bg-oj-gold/10 text-oj-forest"
                        : "border-oj-forest/20 text-oj-ink/60 hover:text-oj-gold"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-col gap-5 border border-oj-forest/15 bg-white/40 p-6">
                {tab === "basics" ? (
                  <>
                    <AField label="Meta title" hint={inputHint(seo.metaTitle, 60)}>
                      <AInput value={seo.metaTitle ?? ""} onChange={(e) => patch({ metaTitle: e.target.value })} />
                    </AField>
                    <AField label="Meta description" hint={inputHint(seo.metaDescription, 155)}>
                      <ATextArea rows={3} value={seo.metaDescription ?? ""} onChange={(e) => patch({ metaDescription: e.target.value })} />
                    </AField>
                    <SerpPreview title={seo.metaTitle ?? ""} description={seo.metaDescription ?? ""} path={path} siteUrl={SITE_URL} />
                    <div className="grid gap-4 sm:grid-cols-2">
                      <AField label="Focus keyword">
                        <AInput value={seo.focusKeyword ?? ""} onChange={(e) => patch({ focusKeyword: e.target.value })} />
                      </AField>
                      <AField label="Canonical URL" hint="Leave blank for the default">
                        <AInput value={seo.canonicalUrl ?? ""} onChange={(e) => patch({ canonicalUrl: e.target.value })} />
                      </AField>
                    </div>
                    <AField label="Secondary keywords">
                      <TagInput values={seo.secondaryKeywords ?? []} onChange={(v) => patch({ secondaryKeywords: v })} />
                    </AField>
                    {descriptor.type !== "system" && descriptor.type !== "faq" ? (
                      <AField label="URL slug" hint="Changing this changes the page URL — add a redirect for the old one">
                        <AInput value={seo.slug ?? ""} onChange={(e) => patch({ slug: e.target.value })} />
                      </AField>
                    ) : null}
                    <div className="flex gap-8">
                      <AToggle label="Noindex (hide from search)" checked={Boolean(seo.noindex)} onChange={(v) => patch({ noindex: v })} />
                      <AToggle label="Nofollow links" checked={Boolean(seo.nofollow)} onChange={(v) => patch({ nofollow: v })} />
                    </div>
                  </>
                ) : null}

                {tab === "social" ? (
                  <>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <AField label="OG title" hint="Falls back to the meta title">
                        <AInput value={seo.ogTitle ?? ""} onChange={(e) => patch({ ogTitle: e.target.value })} />
                      </AField>
                      <AField label="OG image URL">
                        <AInput value={seo.ogImage ?? ""} onChange={(e) => patch({ ogImage: e.target.value })} />
                      </AField>
                    </div>
                    <AField label="OG description">
                      <ATextArea rows={2} value={seo.ogDescription ?? ""} onChange={(e) => patch({ ogDescription: e.target.value })} />
                    </AField>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <AField label="Twitter card">
                        <ASelect value={seo.twitterCard ?? "summary_large_image"} onChange={(e) => patch({ twitterCard: e.target.value })}>
                          <option value="summary_large_image">Large image</option>
                          <option value="summary">Summary</option>
                        </ASelect>
                      </AField>
                      <AField label="Twitter image URL" hint="Falls back to the OG image">
                        <AInput value={seo.twitterImage ?? ""} onChange={(e) => patch({ twitterImage: e.target.value })} />
                      </AField>
                    </div>
                    <p className="font-body text-[11px] font-700 uppercase tracking-[0.2em] text-oj-forest/60">
                      As shared on WhatsApp / LinkedIn / X
                    </p>
                    <SharePreview
                      title={seo.ogTitle || seo.metaTitle || label}
                      description={seo.ogDescription || seo.metaDescription || ""}
                      image={seo.ogImage}
                      siteUrl={SITE_URL}
                    />
                  </>
                ) : null}

                {tab === "ai" ? (
                  <>
                    <AField label="Quick answer" hint="1–3 sentences. This is what AI engines will quote.">
                      <ATextArea rows={3} value={seo.quickAnswer ?? ""} onChange={(e) => patch({ quickAnswer: e.target.value })} />
                    </AField>
                    <QuickAnswerPreview quickAnswer={seo.quickAnswer ?? ""} label={label} />

                    <div>
                      <p className="mb-2 font-body text-[10px] font-700 uppercase tracking-[0.18em] text-oj-forest">
                        Key facts (scannable, extractable)
                      </p>
                      <div className="flex flex-col gap-2">
                        {(seo.keyFacts ?? []).map((fact: Doc, i: number) => (
                          <div key={i} className="flex gap-2">
                            <AInput
                              placeholder="Label"
                              value={fact.label ?? ""}
                              onChange={(e) =>
                                patch({ keyFacts: (seo.keyFacts ?? []).map((f: Doc, j: number) => (j === i ? { ...f, label: e.target.value } : f)) })
                              }
                            />
                            <AInput
                              placeholder="Value"
                              value={fact.value ?? ""}
                              onChange={(e) =>
                                patch({ keyFacts: (seo.keyFacts ?? []).map((f: Doc, j: number) => (j === i ? { ...f, value: e.target.value } : f)) })
                              }
                            />
                            <AButton tone="danger" onClick={() => patch({ keyFacts: (seo.keyFacts ?? []).filter((_: Doc, j: number) => j !== i) })}>
                              ×
                            </AButton>
                          </div>
                        ))}
                        <AButton tone="ghost" onClick={() => patch({ keyFacts: [...(seo.keyFacts ?? []), { label: "", value: "" }] })}>
                          Add key fact
                        </AButton>
                      </div>
                    </div>

                    <AField label="Citation summary" hint="Neutral, fact-dense, quotable verbatim by generative engines — no marketing voice.">
                      <ATextArea rows={4} value={seo.citationSummary ?? ""} onChange={(e) => patch({ citationSummary: e.target.value })} />
                    </AField>

                    <div>
                      <p className="mb-2 font-body text-[10px] font-700 uppercase tracking-[0.18em] text-oj-forest">
                        FAQ builder (compiles to FAQPage structured data)
                      </p>
                      <div className="flex flex-col gap-3">
                        {(seo.faqEntries ?? []).map((entry: Doc, i: number) => (
                          <div key={i} className="flex flex-col gap-2 border border-oj-forest/15 bg-white/50 p-3">
                            <AInput
                              placeholder="Question"
                              value={entry.question ?? ""}
                              onChange={(e) =>
                                patch({ faqEntries: (seo.faqEntries ?? []).map((f: Doc, j: number) => (j === i ? { ...f, question: e.target.value } : f)) })
                              }
                            />
                            <ATextArea
                              rows={2}
                              placeholder="Answer"
                              value={entry.answer ?? ""}
                              onChange={(e) =>
                                patch({ faqEntries: (seo.faqEntries ?? []).map((f: Doc, j: number) => (j === i ? { ...f, answer: e.target.value } : f)) })
                              }
                            />
                            <AButton tone="danger" onClick={() => patch({ faqEntries: (seo.faqEntries ?? []).filter((_: Doc, j: number) => j !== i) })}>
                              Remove
                            </AButton>
                          </div>
                        ))}
                        <AButton tone="ghost" onClick={() => patch({ faqEntries: [...(seo.faqEntries ?? []), { question: "", answer: "" }] })}>
                          Add Q&A pair
                        </AButton>
                      </div>
                      {(seo.faqEntries ?? []).filter((f: Doc) => f.question && f.answer).length > 0 ? (
                        <dl className="mt-4 flex flex-col gap-3 border-l-2 border-oj-gold bg-oj-gold/5 p-4">
                          {(seo.faqEntries ?? [])
                            .filter((f: Doc) => f.question && f.answer)
                            .map((f: Doc, i: number) => (
                              <div key={i}>
                                <dt className="font-body text-sm font-600 text-oj-forest">{f.question}</dt>
                                <dd className="font-body text-xs leading-relaxed text-oj-ink/75">{f.answer}</dd>
                              </div>
                            ))}
                        </dl>
                      ) : null}
                    </div>

                    <AField label="Entity links (sameAs)" hint="Wikipedia, official socials, review platforms — helps engines resolve the brand.">
                      <TagInput values={seo.entityLinks ?? []} onChange={(v) => patch({ entityLinks: v })} placeholder="https://… + Enter" />
                    </AField>

                    <AField label="Last fact-checked" hint="Required before publish — freshness is a trust signal.">
                      <AInput
                        type="date"
                        value={seo.lastFactCheckedAt ? String(seo.lastFactCheckedAt).slice(0, 10) : ""}
                        onChange={(e) => patch({ lastFactCheckedAt: e.target.value || null })}
                      />
                    </AField>
                  </>
                ) : null}

                {tab === "structured" ? (
                  <>
                    <AField label="Schema type" hint="Auto-selected sensibly per page type; override if needed.">
                      <ASelect value={seo.schemaType ?? ""} onChange={(e) => patch({ schemaType: e.target.value })}>
                        <option value="">(default for this page type)</option>
                        {SCHEMA_TYPES.map((t) => (
                          <option key={t} value={t}>{t}</option>
                        ))}
                      </ASelect>
                    </AField>
                    <div>
                      <p className="mb-2 font-body text-[10px] font-700 uppercase tracking-[0.18em] text-oj-forest">
                        Live JSON-LD (exactly what crawlers receive)
                      </p>
                      <pre className="max-h-80 overflow-auto border border-oj-forest/15 bg-oj-forest-deep p-4 font-mono text-[11px] leading-relaxed text-oj-sand">
                        {preview ? JSON.stringify(preview, null, 2) : "Loading preview…"}
                      </pre>
                    </div>
                    <AField label="Advanced JSON-LD override" hint="Replaces the primary schema block only. Validated as JSON before save.">
                      <ATextArea rows={8} value={jsonText} onChange={(e) => setJsonText(e.target.value)} placeholder='{"@type": "Product", …}' />
                    </AField>
                  </>
                ) : null}

                {tab === "publish" ? (
                  <>
                    <p className="font-body text-[10px] font-700 uppercase tracking-[0.18em] text-oj-forest">Preview as Google</p>
                    <SerpPreview title={seo.metaTitle ?? ""} description={seo.metaDescription ?? ""} path={path} siteUrl={SITE_URL} />
                    <p className="font-body text-[10px] font-700 uppercase tracking-[0.18em] text-oj-forest">Preview as social share</p>
                    <SharePreview title={seo.ogTitle || seo.metaTitle || label} description={seo.ogDescription || seo.metaDescription || ""} image={seo.ogImage} siteUrl={SITE_URL} />
                    <p className="font-body text-[10px] font-700 uppercase tracking-[0.18em] text-oj-forest">Preview as AI quick answer</p>
                    <QuickAnswerPreview quickAnswer={seo.quickAnswer ?? ""} label={label} />
                    <div className="flex flex-wrap items-center justify-between gap-4 border-t border-oj-forest/10 pt-4">
                      <p className="font-body text-xs text-oj-ink/55">
                        Last updated{" "}
                        {seo.updatedAt ? new Date(seo.updatedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "never"}
                        {updatedByEmail ? ` by ${updatedByEmail}` : ""}
                      </p>
                      <div className="flex gap-2">
                        <AButton tone="ghost" onClick={() => void save(false)} disabled={saving}>
                          Save draft
                        </AButton>
                        {descriptor.canPublish && !descriptor.live ? (
                          <AButton onClick={() => void save(true)} disabled={saving}>
                            Publish
                          </AButton>
                        ) : (
                          <AButton onClick={() => void save(false)} disabled={saving}>
                            Save & go live
                          </AButton>
                        )}
                      </div>
                    </div>
                  </>
                ) : null}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
