"use client";

import { useCallback, useEffect, useState } from "react";
import { AField, AInput, ASelect, useAdminApi } from "@/components/admin/kit";

interface LogRow {
  id: string;
  action: string;
  entityType: string;
  entityId?: string;
  actorEmail?: string;
  createdAt: string;
}

/**
 * Users & Access → Activity Logs / Audit Logs. Both sidebar entries open this
 * page — they read the same append-only AuditLog collection (CLAUDE.md §5);
 * one feed viewed live, filtered and exported to satisfy either use case.
 */
export default function AuditLogsAdminPage() {
  const api = useAdminApi();
  const [items, setItems] = useState<LogRow[]>([]);
  const [entityTypes, setEntityTypes] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [entityType, setEntityType] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const load = useCallback(async () => {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (entityType) params.set("entityType", entityType);
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    const data = await api<{ items: LogRow[]; entityTypes: string[] }>(`/api/admin/audit-logs?${params}`);
    if (data) {
      setItems(data.items);
      setEntityTypes(data.entityTypes);
    }
  }, [api, query, entityType, from, to]);

  useEffect(() => {
    void load();
  }, [load]);

  const exportUrl = `/api/admin/audit-logs?format=csv${entityType ? `&entityType=${encodeURIComponent(entityType)}` : ""}${query ? `&q=${encodeURIComponent(query)}` : ""}${from ? `&from=${from}` : ""}${to ? `&to=${to}` : ""}`;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-500 text-oj-forest">Activity &amp; audit logs</h1>
          <p className="mt-1 font-body text-sm font-300 text-oj-ink/70">
            Append-only record of every admin action — who did what, to what, and when.
          </p>
        </div>
        <a
          href={exportUrl}
          className="border border-oj-forest/30 px-4 py-2.5 font-body text-[11px] font-600 uppercase tracking-[0.16em] text-oj-forest hover:border-oj-gold hover:text-oj-gold"
        >
          Export CSV
        </a>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="max-w-xs flex-1">
          <AField label="Search">
            <AInput type="search" placeholder="Action, actor, entity…" value={query} onChange={(e) => setQuery(e.target.value)} />
          </AField>
        </div>
        <AField label="Entity type">
          <ASelect value={entityType} onChange={(e) => setEntityType(e.target.value)} style={{ minWidth: 160 }}>
            <option value="">All</option>
            {entityTypes.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </ASelect>
        </AField>
        <AField label="From">
          <AInput type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </AField>
        <AField label="To">
          <AInput type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </AField>
      </div>

      <div className="overflow-x-auto border border-oj-forest/15 bg-white/40">
        <table className="w-full min-w-[720px] text-left">
          <thead>
            <tr className="border-b border-oj-forest/15">
              {["Action", "Entity", "Actor", "When"].map((h) => (
                <th key={h} className="px-4 py-3 font-body text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {items.map((row) => (
              <tr key={row.id} className="border-b border-oj-forest/10 last:border-0">
                <td className="px-4 py-3 font-body text-sm text-oj-forest">{row.action.replace(/\./g, ": ")}</td>
                <td className="px-4 py-3 font-body text-xs text-oj-ink/75">
                  {row.entityType}
                  {row.entityId ? ` (${row.entityId})` : ""}
                </td>
                <td className="px-4 py-3 font-body text-xs text-oj-ink/75">{row.actorEmail || "System"}</td>
                <td className="px-4 py-3 font-body text-xs text-oj-ink/75">
                  {new Date(row.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                </td>
              </tr>
            ))}
            {items.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-10 text-center font-body text-sm text-oj-ink/75">
                  No activity matches these filters.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
