"use client";

import { useCallback, useEffect, useState } from "react";
import { AButton, AInput, useAdminApi } from "@/components/admin/kit";
import { useToast } from "@/components/ui/ToastProvider";

/**
 * Generic list + editor for registry resources (src/lib/admin/resources.ts).
 * Every CMS module is this component plus a per-resource form definition —
 * the owner learns one editing pattern and it never changes shape.
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- heterogeneous admin documents
export type AdminDoc = Record<string, any> & { _id: string };

export interface Column {
  key: string;
  label: string;
  render?: (doc: AdminDoc) => React.ReactNode;
}

interface ResourceManagerProps {
  resource: string;
  title: string;
  singular: string;
  intro?: string;
  columns: Column[];
  emptyDoc: () => Record<string, unknown>;
  /** Renders the editor fields; mutate via set(path, value). */
  renderForm: (doc: AdminDoc, set: (patch: Record<string, unknown>) => void) => React.ReactNode;
  /** Strip server-side fields before PATCH/POST. */
  toPayload?: (doc: AdminDoc) => Record<string, unknown>;
  deletable?: boolean;
  creatable?: boolean;
  searchable?: boolean;
}

export function ResourceManager({
  resource,
  title,
  singular,
  intro,
  columns,
  emptyDoc,
  renderForm,
  toPayload,
  deletable = true,
  creatable = true,
  searchable = true,
}: ResourceManagerProps) {
  const api = useAdminApi();
  const { toast } = useToast();
  const [items, setItems] = useState<AdminDoc[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<AdminDoc | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(
    async (q = "") => {
      setLoading(true);
      const data = await api<{ items: AdminDoc[] }>(
        `/api/admin/resources/${resource}${q ? `?q=${encodeURIComponent(q)}` : ""}`,
      );
      if (data) setItems(data.items);
      setLoading(false);
    },
    [api, resource],
  );

  useEffect(() => {
    void load();
  }, [load]);

  // A sidebar entry can deep-link straight into "new" (e.g. Content/CMS →
  // Create Blog → /admin/cms/journal?new=1) instead of just landing on the list.
  useEffect(() => {
    if (creatable && typeof window !== "undefined" && new URLSearchParams(window.location.search).get("new") === "1") {
      setEditing({ _id: "", ...emptyDoc() });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function openEditor(id?: string) {
    if (!id) {
      setEditing({ _id: "", ...emptyDoc() });
      return;
    }
    const data = await api<{ item: AdminDoc }>(`/api/admin/resources/${resource}/${id}`);
    if (data) setEditing(data.item);
  }

  async function save() {
    if (!editing) return;
    setSaving(true);
    const { _id, ...rest } = editing;
    const payload = toPayload ? toPayload(editing) : rest;
    const isNew = !_id;
    const result = await api<{ item: AdminDoc }>(
      isNew ? `/api/admin/resources/${resource}` : `/api/admin/resources/${resource}/${_id}`,
      { method: isNew ? "POST" : "PATCH", body: JSON.stringify(payload) },
    );
    setSaving(false);
    if (result) {
      toast(isNew ? `${singular} created — live on the storefront.` : `${singular} saved — live on the storefront.`);
      setEditing(null);
      void load(query);
    }
  }

  async function remove(id: string) {
    if (!window.confirm(`Delete this ${singular.toLowerCase()}? This can't be undone.`)) return;
    const result = await api<{ ok: boolean }>(`/api/admin/resources/${resource}/${id}`, {
      method: "DELETE",
    });
    if (result) {
      toast(`${singular} removed.`);
      void load(query);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-500 text-oj-forest">{title}</h1>
          {intro ? <p className="mt-1 font-body text-sm font-300 text-oj-ink/70">{intro}</p> : null}
        </div>
        {creatable ? <AButton onClick={() => void openEditor()}>New {singular}</AButton> : null}
      </div>

      {searchable ? (
        <div className="max-w-sm">
          <AInput
            type="search"
            placeholder={`Search ${title.toLowerCase()}…`}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              void load(e.target.value);
            }}
          />
        </div>
      ) : null}

      <div className="overflow-x-auto border border-oj-forest/15 bg-white/40">
        <table className="w-full min-w-[640px] text-left">
          <thead>
            <tr className="border-b border-oj-forest/15">
              {columns.map((c) => (
                <th key={c.key} scope="col" className="px-4 py-3 font-body text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">
                  {c.label}
                </th>
              ))}
              <th scope="col" className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {items.map((doc) => (
              <tr key={doc._id} className="border-b border-oj-forest/10 last:border-0">
                {columns.map((c) => (
                  <td key={c.key} className="px-4 py-3 font-body text-sm text-oj-ink/85">
                    {c.render ? c.render(doc) : String(doc[c.key] ?? "—")}
                  </td>
                ))}
                <td className="px-4 py-3 text-right">
                  <div className="flex justify-end gap-2">
                    <AButton tone="ghost" onClick={() => void openEditor(doc._id)}>
                      Edit
                    </AButton>
                    {deletable ? (
                      <AButton tone="danger" onClick={() => void remove(doc._id)}>
                        Delete
                      </AButton>
                    ) : null}
                  </div>
                </td>
              </tr>
            ))}
            {!loading && items.length === 0 ? (
              <tr>
                <td colSpan={columns.length + 1} className="px-4 py-10 text-center font-body text-sm text-oj-ink/75">
                  Nothing here yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      {editing ? (
        <div className="fixed inset-0 z-[85] flex justify-end bg-oj-forest-deep/40 backdrop-blur-[2px]" role="dialog" aria-modal="true" aria-label={`Edit ${singular}`}>
          <div className="flex h-full w-full max-w-2xl flex-col bg-oj-cream shadow-2xl">
            <div className="flex items-center justify-between border-b border-oj-forest/15 px-6 py-4">
              <h2 className="font-display text-xl font-500 text-oj-forest">
                {editing._id ? `Edit ${singular.toLowerCase()}` : `New ${singular.toLowerCase()}`}
              </h2>
              <button type="button" aria-label="Close" onClick={() => setEditing(null)} className="px-2 font-body text-lg text-oj-forest hover:text-oj-gold">
                ×
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-5">
              <div className="flex flex-col gap-4">
                {renderForm(editing, (patch) => setEditing((prev) => (prev ? { ...prev, ...patch } : prev)))}
              </div>
            </div>
            <div className="flex justify-end gap-3 border-t border-oj-forest/15 px-6 py-4">
              <AButton tone="ghost" onClick={() => setEditing(null)}>
                Cancel
              </AButton>
              <AButton onClick={() => void save()} disabled={saving}>
                {saving ? "Saving…" : "Save & publish live"}
              </AButton>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
