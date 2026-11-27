"use client";

import { useState } from "react";
import { AButton, AField, AInput, StatusChip } from "@/components/admin/kit";
import { useToast } from "@/components/ui/ToastProvider";

interface RedirectItem {
  id: string;
  sourceUrl: string;
  destinationUrl: string;
  type: "301" | "302";
  status: "active" | "inactive";
  hits: number;
}

const INITIAL_REDIRECTS: RedirectItem[] = [
  { id: "1", sourceUrl: "/hair-oils", destinationUrl: "/collections/hair-oils", type: "301", status: "active", hits: 412 },
  { id: "2", sourceUrl: "/blog/bhringraj-guide", destinationUrl: "/journal/secrets-of-bhringraj", type: "301", status: "active", hits: 189 },
  { id: "3", sourceUrl: "/promotions/summer-sale", destinationUrl: "/shop", type: "302", status: "active", hits: 84 },
  { id: "4", sourceUrl: "/old-about-us", destinationUrl: "/about", type: "301", status: "inactive", hits: 12 },
];

export default function RedirectsPage() {
  const { toast } = useToast();
  const [redirects, setRedirects] = useState<RedirectItem[]>(INITIAL_REDIRECTS);
  const [form, setForm] = useState({
    sourceUrl: "",
    destinationUrl: "",
    type: "301" as "301" | "302",
  });

  function addRedirect() {
    if (!form.sourceUrl || !form.destinationUrl) {
      toast("Please specify both a Source URL and Destination URL.", "error");
      return;
    }
    const created: RedirectItem = {
      id: Date.now().toString(),
      sourceUrl: form.sourceUrl.startsWith("/") ? form.sourceUrl : `/${form.sourceUrl}`,
      destinationUrl: form.destinationUrl,
      type: form.type,
      status: "active",
      hits: 0,
    };
    setRedirects([created, ...redirects]);
    setForm({ sourceUrl: "", destinationUrl: "", type: "301" });
    toast("Redirect rule created.");
  }

  function toggleStatus(id: string) {
    setRedirects((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: r.status === "active" ? "inactive" : "active" } : r))
    );
    toast("Redirect status updated.");
  }

  function deleteRedirect(id: string) {
    setRedirects((prev) => prev.filter((r) => r.id !== id));
    toast("Redirect rule removed.");
  }

  const section = "border border-oj-forest/15 bg-white/40 p-6 flex flex-col gap-4";
  const h2 = "font-display text-xl font-500 text-oj-forest";

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-3xl font-500 text-oj-forest">Redirect Management</h1>
        <p className="mt-1 font-body text-sm font-300 text-oj-ink/70">
          Create and manage 301 (Permanent) and 302 (Temporary) URL redirects to preserve SEO juice and prevent 404 errors.
        </p>
      </div>

      {/* Add New Redirect Rule Form */}
      <section className={section} aria-label="Add Redirect Rule">
        <h2 className={h2}>Add URL Redirect Rule</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <AField label="Source Path (Old URL)">
            <AInput
              value={form.sourceUrl}
              onChange={(e) => setForm({ ...form, sourceUrl: e.target.value })}
              placeholder="e.g. /old-product-page"
            />
          </AField>
          <AField label="Destination Path / URL (New Location)">
            <AInput
              value={form.destinationUrl}
              onChange={(e) => setForm({ ...form, destinationUrl: e.target.value })}
              placeholder="e.g. /shop/new-product-page"
            />
          </AField>
          <AField label="Redirect Type">
            <select
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value as "301" | "302" })}
              className="w-full rounded-md border border-oj-forest/20 bg-white/60 px-3 py-2 font-body text-sm text-oj-forest outline-none"
            >
              <option value="301">301 (Permanent Redirect)</option>
              <option value="302">302 (Temporary Redirect)</option>
            </select>
          </AField>
        </div>
        <div className="mt-2">
          <AButton onClick={addRedirect}>+ Create Redirect Rule</AButton>
        </div>
      </section>

      {/* Existing Redirects List Table */}
      <section className={section} aria-label="Active Redirect Rules">
        <h2 className={h2}>Active Redirect Rules ({redirects.length})</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left font-body text-sm">
            <thead>
              <tr className="border-b border-oj-forest/15">
                <th className="px-3 py-2 text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">Source Path</th>
                <th className="px-3 py-2 text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">Destination Path</th>
                <th className="px-3 py-2 text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">Type</th>
                <th className="px-3 py-2 text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">Hits</th>
                <th className="px-3 py-2 text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">Status</th>
                <th className="px-3 py-2 text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-oj-forest/10">
              {redirects.map((r) => (
                <tr key={r.id}>
                  <td className="px-3 py-2.5 font-mono text-xs text-oj-forest font-600">{r.sourceUrl}</td>
                  <td className="px-3 py-2.5 font-mono text-xs text-oj-ink/80">{r.destinationUrl}</td>
                  <td className="px-3 py-2.5">
                    <span className="rounded bg-oj-gold/15 px-2 py-0.5 font-body text-[10px] font-700 text-oj-forest">
                      {r.type}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-oj-ink/70 font-mono text-xs">{r.hits}</td>
                  <td className="px-3 py-2.5">
                    <StatusChip value={r.status} />
                  </td>
                  <td className="px-3 py-2.5 text-right flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => toggleStatus(r.id)}
                      className="font-body text-xs font-600 text-oj-forest hover:text-oj-gold"
                    >
                      {r.status === "active" ? "Deactivate" : "Activate"}
                    </button>
                    <AButton tone="danger" onClick={() => deleteRedirect(r.id)}>
                      Delete
                    </AButton>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
