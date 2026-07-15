"use client";

import { useCallback, useEffect, useState } from "react";
import { ResourceManager } from "@/components/admin/ResourceManager";
import { AButton, AField, AInput, ASelect, ATextArea, AToggle, StatusChip, useAdminApi } from "@/components/admin/kit";
import { useToast } from "@/components/ui/ToastProvider";

/** Global tab of the Control Center (§7A): brand facts, robots.txt with
 *  AI-crawler toggles, llms.txt, sitemap status, redirects, site checklist. */

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- settings document
type Doc = Record<string, any>;

const DEFAULT_CRAWLERS = ["GPTBot", "ClaudeBot", "Google-Extended", "PerplexityBot", "CCBot", "Amazonbot"];

interface PageSummary {
  type: string;
  id: string;
  label: string;
  status: "green" | "amber" | "red";
  flags: { level: string; message: string }[];
}

export function GlobalTab({
  groups,
  onChanged,
}: {
  groups: Record<string, PageSummary[]>;
  onChanged: () => void;
}) {
  const api = useAdminApi();
  const { toast } = useToast();
  const [doc, setDoc] = useState<Doc | null>(null);
  const [saving, setSaving] = useState(false);
  const [testPath, setTestPath] = useState("");
  const [testResult, setTestResult] = useState<string | null>(null);
  const [regenerating, setRegenerating] = useState(false);

  const load = useCallback(async () => {
    const res = await api<{ settings: Doc }>("/api/admin/settings");
    if (res) setDoc(res.settings ?? {});
  }, [api]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!doc) return <p className="font-body text-sm text-oj-ink/75" aria-busy="true">Loading…</p>;

  const set = (patch: Doc) => setDoc((d: Doc | null) => ({ ...(d ?? {}), ...patch }));
  const crawlers: { bot: string; allow: boolean }[] =
    doc.aiCrawlerPolicy?.length > 0
      ? doc.aiCrawlerPolicy
      : DEFAULT_CRAWLERS.map((bot) => ({ bot, allow: true }));

  async function save() {
    setSaving(true);
    const res = await api<{ settings: Doc }>("/api/admin/settings", {
      method: "PATCH",
      body: JSON.stringify({
        storeName: doc!.storeName,
        phone: doc!.phone ?? "",
        googleBusinessProfileUrl: doc!.googleBusinessProfileUrl ?? "",
        brandFacts: doc!.brandFacts ?? {},
        social: doc!.social ?? {},
        robotsTxt: doc!.robotsTxt ?? "",
        llmsTxt: doc!.llmsTxt ?? "",
        aiCrawlerPolicy: crawlers,
      }),
    });
    setSaving(false);
    if (res) {
      toast("Global SEO settings saved — robots.txt and llms.txt updated live.");
      setDoc(res.settings);
      onChanged();
    }
  }

  async function regenerateSitemap() {
    setRegenerating(true);
    const res = await api<{ urls: number; generatedAt: string }>("/api/admin/seo/sitemap-regenerate", {
      method: "POST",
    });
    setRegenerating(false);
    if (res) {
      toast(`Sitemap regenerated — ${res.urls} URLs.`);
      set({ sitemapLastGeneratedAt: res.generatedAt });
    }
  }

  async function testRedirect() {
    const res = await api<{ matched: boolean; toPath?: string; statusCode?: number }>(
      `/api/admin/seo/redirect-test?path=${encodeURIComponent(testPath)}`,
    );
    if (res) {
      setTestResult(res.matched ? `→ ${res.toPath} (${res.statusCode})` : "No redirect matches — would 404.");
    }
  }

  const problems = Object.values(groups)
    .flat()
    .filter((p) => p.status !== "green")
    .sort((a, b) => (a.status === "red" ? -1 : 1) - (b.status === "red" ? -1 : 1));

  const section = "border border-oj-forest/15 bg-white/40 p-6 flex flex-col gap-4";
  const h2 = "font-display text-xl font-500 text-oj-forest";

  return (
    <div className="flex flex-col gap-6">
      <section className={section} aria-label="Brand facts">
        <h2 className={h2}>Brand facts (feeds NAP + Organization schema everywhere)</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <AField label="Official name">
            <AInput value={doc.storeName ?? ""} onChange={(e) => set({ storeName: e.target.value })} />
          </AField>
          <AField label="Phone">
            <AInput value={doc.phone ?? ""} onChange={(e) => set({ phone: e.target.value })} />
          </AField>
        </div>
        <AField label="Founding one-liner">
          <ATextArea rows={2} value={doc.brandFacts?.oneLiner ?? ""} onChange={(e) => set({ brandFacts: { ...doc.brandFacts, oneLiner: e.target.value } })} />
        </AField>
        <AField label="Founding story (one sentence)">
          <ATextArea rows={2} value={doc.brandFacts?.foundingStory ?? ""} onChange={(e) => set({ brandFacts: { ...doc.brandFacts, foundingStory: e.target.value } })} />
        </AField>
        <div className="grid gap-4 sm:grid-cols-2">
          <AField label="Google Business Profile URL">
            <AInput value={doc.googleBusinessProfileUrl ?? ""} onChange={(e) => set({ googleBusinessProfileUrl: e.target.value })} />
          </AField>
          <AField label="Instagram URL">
            <AInput value={doc.social?.instagram ?? ""} onChange={(e) => set({ social: { ...doc.social, instagram: e.target.value } })} />
          </AField>
        </div>
      </section>

      <section className={section} aria-label="robots.txt">
        <h2 className={h2}>robots.txt</h2>
        <AField label="Raw body" hint="AI-crawler toggles and the sitemap line are appended automatically below this.">
          <ATextArea rows={5} value={doc.robotsTxt ?? ""} onChange={(e) => set({ robotsTxt: e.target.value })} />
        </AField>
        <div>
          <p className="mb-2 font-body text-[10px] font-700 uppercase tracking-[0.18em] text-oj-forest">
            AI crawler access (all allowed by default — discoverability is the goal)
          </p>
          <div className="grid gap-2 sm:grid-cols-3">
            {crawlers.map((c, i) => (
              <AToggle
                key={c.bot}
                label={c.bot}
                checked={c.allow}
                onChange={(allow) =>
                  set({ aiCrawlerPolicy: crawlers.map((row, j) => (j === i ? { ...row, allow } : row)) })
                }
              />
            ))}
          </div>
        </div>
        <p className="font-body text-xs text-oj-ink/75">
          Live at <a href="/robots.txt" target="_blank" rel="noopener noreferrer" className="text-oj-gold underline">/robots.txt</a>
        </p>
      </section>

      <section className={section} aria-label="llms.txt">
        <h2 className={h2}>llms.txt</h2>
        <AField label="Content" hint="Leave blank to auto-draft from brand facts — it never drifts out of sync.">
          <ATextArea rows={8} value={doc.llmsTxt ?? ""} onChange={(e) => set({ llmsTxt: e.target.value })} />
        </AField>
        <p className="font-body text-xs text-oj-ink/75">
          Live at <a href="/llms.txt" target="_blank" rel="noopener noreferrer" className="text-oj-gold underline">/llms.txt</a>
        </p>
      </section>

      <div>
        <AButton onClick={() => void save()} disabled={saving}>
          {saving ? "Saving…" : "Save global settings"}
        </AButton>
      </div>

      <section className={section} aria-label="Sitemap">
        <h2 className={h2}>Sitemap</h2>
        <div className="flex flex-wrap items-center gap-4">
          <AButton onClick={() => void regenerateSitemap()} disabled={regenerating}>
            {regenerating ? "Regenerating…" : "Regenerate now"}
          </AButton>
          <p className="font-body text-xs text-oj-ink/75">
            Generated live from the database on every request · last regenerated{" "}
            {doc.sitemapLastGeneratedAt
              ? new Date(doc.sitemapLastGeneratedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })
              : "never"}
            {" · "}
            <a href="/sitemap.xml" target="_blank" rel="noopener noreferrer" className="text-oj-gold underline">/sitemap.xml</a>
            {" · "}
            <a href="/sitemap-images.xml" target="_blank" rel="noopener noreferrer" className="text-oj-gold underline">/sitemap-images.xml</a>
          </p>
        </div>
      </section>

      <section className={section} aria-label="Redirect tester">
        <h2 className={h2}>Test a redirect</h2>
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-64 flex-1">
            <AField label="Path to test">
              <AInput placeholder="/old-page" value={testPath} onChange={(e) => setTestPath(e.target.value)} />
            </AField>
          </div>
          <AButton tone="ghost" onClick={() => void testRedirect()}>Test</AButton>
        </div>
        {testResult ? <p className="font-body text-sm text-oj-forest">{testResult}</p> : null}
      </section>

      <ResourceManager
        resource="redirects"
        title="Redirects"
        singular="Redirect"
        intro="Old path → new path. Use these whenever a slug changes."
        columns={[
          { key: "fromPath", label: "From" },
          { key: "toPath", label: "To" },
          { key: "statusCode", label: "Type", render: (d) => (d.statusCode === 302 ? "302 temporary" : "301 permanent") },
          { key: "active", label: "Status", render: (d) => <StatusChip value={d.active ? "active" : "inactive"} /> },
        ]}
        emptyDoc={() => ({ fromPath: "", toPath: "", statusCode: 301, active: true, note: "" })}
        renderForm={(d, setD) => (
          <>
            <AField label="From path">
              <AInput placeholder="/old-page" value={d.fromPath ?? ""} onChange={(e) => setD({ fromPath: e.target.value })} />
            </AField>
            <AField label="To path or URL">
              <AInput placeholder="/new-page" value={d.toPath ?? ""} onChange={(e) => setD({ toPath: e.target.value })} />
            </AField>
            <AField label="Type">
              <ASelect value={d.statusCode ?? 301} onChange={(e) => setD({ statusCode: Number(e.target.value) })}>
                <option value={301}>301 — permanent (passes SEO signals)</option>
                <option value={302}>302 — temporary</option>
              </ASelect>
            </AField>
            <AField label="Note (optional)">
              <AInput value={d.note ?? ""} onChange={(e) => setD({ note: e.target.value })} />
            </AField>
            <AToggle label="Active" checked={Boolean(d.active)} onChange={(v) => setD({ active: v })} />
          </>
        )}
        toPayload={(d) => ({
          fromPath: d.fromPath,
          toPath: d.toPath,
          statusCode: d.statusCode ?? 301,
          active: Boolean(d.active),
          note: d.note ?? "",
        })}
      />

      <section className={section} aria-label="Site health">
        <h2 className={h2}>Page checklist ({problems.length} pages need attention)</h2>
        {problems.length === 0 ? (
          <p className="font-body text-sm text-oj-ink/75">Every page is green. Quietly impressive.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {problems.slice(0, 20).map((p) => (
              <li key={`${p.type}-${p.id}`} className="flex flex-wrap items-center gap-3 border-b border-oj-forest/10 pb-2 last:border-0">
                <span className={`h-2 w-2 shrink-0 rounded-full ${p.status === "red" ? "bg-red-700" : "bg-oj-gold"}`} />
                <span className="font-body text-sm font-600 text-oj-forest">{p.label}</span>
                <span className="font-body text-xs text-oj-ink/75">
                  {p.flags.map((f) => f.message).join(" · ")}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
