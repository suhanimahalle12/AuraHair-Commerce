"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { AButton, useAdminApi } from "@/components/admin/kit";
import { useToast } from "@/components/ui/ToastProvider";

interface Asset {
  key: string;
  url: string;
  sizeBytes: number;
  uploadedAt: string;
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** System → Media Library: every image ever uploaded via the admin panel (product photos, CMS images, etc). */
export default function MediaLibraryAdminPage() {
  const api = useAdminApi();
  const { toast } = useToast();
  const [items, setItems] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const data = await api<{ items: Asset[] }>("/api/admin/media");
    if (data) setItems(data.items);
    setLoading(false);
  }, [api]);

  useEffect(() => {
    void load();
  }, [load]);

  async function remove(key: string) {
    if (!window.confirm("Delete this file permanently? Any product or page still referencing it will show a broken image.")) return;
    const res = await api<{ deleted: boolean }>(`/api/admin/media?key=${encodeURIComponent(key)}`, { method: "DELETE" });
    if (res) {
      toast("File deleted.");
      void load();
    }
  }

  async function copyUrl(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(url);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      toast("Couldn't copy — select and copy manually.", "error");
    }
  }

  const filtered = query ? items.filter((a) => a.key.toLowerCase().includes(query.toLowerCase())) : items;
  const totalSize = items.reduce((t, a) => t + a.sizeBytes, 0);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-500 text-oj-forest">Media library</h1>
          <p className="mt-1 font-body text-sm font-300 text-oj-ink/70">
            {items.length} file{items.length === 1 ? "" : "s"} · {formatSize(totalSize)} — uploaded via product, CMS
            and content editors across the panel.
          </p>
        </div>
        <input
          type="search"
          placeholder="Filter by filename…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full max-w-xs border border-oj-forest/25 bg-white/70 px-3 py-2.5 font-body text-sm text-oj-ink outline-none focus:border-oj-gold"
        />
      </div>

      {loading ? (
        <p className="font-body text-sm text-oj-ink/75" aria-busy="true">Loading…</p>
      ) : filtered.length === 0 ? (
        <p className="py-10 text-center font-body text-sm text-oj-ink/75">
          {items.length === 0 ? "Nothing uploaded yet — images added from any editor will show up here." : "No files match."}
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {filtered.map((a) => (
            <div key={a.key} className="flex flex-col overflow-hidden border border-oj-forest/15 bg-white/40">
              <div className="relative aspect-square bg-oj-sand/20">
                <Image src={a.url} alt="" fill sizes="200px" className="object-cover" />
              </div>
              <div className="flex flex-1 flex-col gap-1.5 p-2.5">
                <p className="truncate font-body text-[11px] text-oj-ink/75" title={a.key}>
                  {a.key.split("/").pop()}
                </p>
                <p className="font-body text-[10px] text-oj-ink/50">
                  {formatSize(a.sizeBytes)} · {new Date(a.uploadedAt).toLocaleDateString("en-IN", { dateStyle: "medium" })}
                </p>
                <div className="mt-auto flex gap-1.5 pt-1.5">
                  <button
                    type="button"
                    onClick={() => void copyUrl(a.url)}
                    className="flex-1 border border-oj-forest/25 py-1 font-body text-[10px] font-600 uppercase tracking-[0.08em] text-oj-forest hover:border-oj-gold"
                  >
                    {copied === a.url ? "Copied" : "Copy URL"}
                  </button>
                  <AButton tone="danger" onClick={() => void remove(a.key)}>
                    ×
                  </AButton>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
