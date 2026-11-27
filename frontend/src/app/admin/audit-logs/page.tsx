"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AField, AInput, ASelect, useAdminApi } from "@/components/admin/kit";

interface LogRow {
  id: string;
  action: string;
  entityType: string;
  entityId?: string;
  actorEmail?: string;
  createdAt: string;
}

type LogTab = "activity" | "audit";

/**
 * Users & Access → Activity Logs vs Audit Logs are two views over the same
 * append-only AuditLog collection (CLAUDE.md §5), split by action category:
 * admin-account/role/access changes ("admin-users.*") are audit-sensitive,
 * everything else is day-to-day team activity. Never mixed in either view.
 */
function isAuditAction(action: string): boolean {
  return action.startsWith("admin-users.");
}

const COPY: Record<LogTab, { title: string; subtitle: string; empty: string; filename: string }> = {
  activity: {
    title: "Activity logs",
    subtitle: "Day-to-day team actions — products, orders, content, and more.",
    empty: "No activity matches these filters.",
    filename: "ojas-activity-log",
  },
  audit: {
    title: "Audit logs",
    subtitle: "Security-sensitive events — admin account, role, and access changes.",
    empty: "No audit events match these filters.",
    filename: "ojas-audit-log",
  },
};

function toCsv(rows: LogRow[]): string {
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const lines = [
    "action,entity_type,entity_id,actor_email,at",
    ...rows.map((r) =>
      [esc(r.action), esc(r.entityType), esc(r.entityId ?? ""), esc(r.actorEmail ?? "system"), new Date(r.createdAt).toISOString()].join(","),
    ),
  ];
  return lines.join("\r\n");
}

function downloadCsv(filename: string, rows: LogRow[]) {
  const blob = new Blob([toCsv(rows)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${filename}-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function AuditLogsAdminPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlTab = searchParams.get("tab") === "audit" ? "audit" : "activity";
  const [tab, setTabState] = useState<LogTab>(urlTab);

  useEffect(() => setTabState(urlTab), [urlTab]);

  function setTab(t: LogTab) {
    setTabState(t);
    router.replace(`/admin/audit-logs?tab=${t}`, { scroll: false });
  }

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
      const filtered = data.items.filter((row) => (tab === "audit" ? isAuditAction(row.action) : !isAuditAction(row.action)));
      setItems(filtered);
      setEntityTypes(Array.from(new Set(filtered.map((row) => row.entityType))).sort());
    }
  }, [api, query, entityType, from, to, tab]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    setEntityType("");
  }, [tab]);

  const copy = COPY[tab];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-500 text-oj-forest">{copy.title}</h1>
          <p className="mt-1 font-body text-sm font-300 text-oj-ink/70">{copy.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => downloadCsv(copy.filename, items)}
          className="border border-oj-forest/30 px-4 py-2.5 font-body text-[11px] font-600 uppercase tracking-[0.16em] text-oj-forest hover:border-oj-gold hover:text-oj-gold"
        >
          Export CSV
        </button>
      </div>

      <div className="flex gap-2">
        {(["activity", "audit"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`border px-5 py-2.5 font-body text-[11px] font-600 uppercase tracking-[0.16em] transition-colors ${
              tab === t ? "border-oj-gold bg-oj-gold/10 text-oj-forest" : "border-oj-forest/20 text-oj-ink/75 hover:text-oj-gold"
            }`}
          >
            {t === "activity" ? "Activity Logs" : "Audit Logs"}
          </button>
        ))}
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
                  {copy.empty}
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function AuditLogsAdminPage() {
  return (
    <Suspense>
      <AuditLogsAdminPageInner />
    </Suspense>
  );
}
