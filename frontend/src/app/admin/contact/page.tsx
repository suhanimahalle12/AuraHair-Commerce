"use client";

import { useCallback, useEffect, useState } from "react";
import { AButton, AInput, ASelect, ATextArea, StatusChip, useAdminApi } from "@/components/admin/kit";
import { useToast } from "@/components/ui/ToastProvider";

interface Submission {
  id: string;
  name: string;
  email: string;
  phone?: string;
  subject?: string;
  message: string;
  status: "new" | "read" | "responded";
  createdAt: string;
}

/** Contact inbox (Bug sheet #6): view, search, filter, reply, mark read, delete, export. */
export default function ContactAdminPage() {
  const api = useAdminApi();
  const { toast } = useToast();
  const [items, setItems] = useState<Submission[]>([]);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [replies, setReplies] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (status) params.set("status", status);
    const data = await api<{ items: Submission[] }>(`/api/admin/contact?${params}`);
    if (data) setItems(data.items);
  }, [api, query, status]);

  useEffect(() => {
    void load();
  }, [load]);

  async function setSubmissionStatus(id: string, next: Submission["status"]) {
    const res = await api<{ item: unknown }>(`/api/admin/contact/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status: next }),
    });
    if (res) {
      toast(`Marked as ${next}.`);
      void load();
    }
  }

  async function sendReply(id: string) {
    const reply = (replies[id] ?? "").trim();
    if (reply.length < 2) {
      toast("Write the reply first.", "error");
      return;
    }
    setSending(true);
    try {
      const res = await api<{ replyDelivered?: boolean }>(`/api/admin/contact/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ reply }),
      });
      if (res) {
        toast(
          res.replyDelivered
            ? "Reply emailed to the customer."
            : "Reply recorded — email transport is not configured, so it was logged instead.",
        );
        setReplies((r) => ({ ...r, [id]: "" }));
        void load();
      }
    } finally {
      setSending(false);
    }
  }

  async function remove(id: string) {
    if (!window.confirm("Delete this message permanently?")) return;
    const res = await api<{ deleted: boolean }>(`/api/admin/contact/${id}`, { method: "DELETE" });
    if (res) {
      toast("Message deleted.");
      if (openId === id) setOpenId(null);
      void load();
    }
  }

  const exportUrl = `/api/admin/contact?format=csv${status ? `&status=${encodeURIComponent(status)}` : ""}${query ? `&q=${encodeURIComponent(query)}` : ""}`;

  function toggleOpen(s: Submission) {
    const next = openId === s.id ? null : s.id;
    setOpenId(next);
    // Opening an unread message marks it read — mirrors a mail client.
    if (next && s.status === "new") void setSubmissionStatus(s.id, "read");
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-500 text-oj-forest">Contact inbox</h1>
          <p className="mt-1 font-body text-sm font-300 text-oj-ink/70">
            Every message from the storefront contact form — reply, mark read, or export.
          </p>
        </div>
        <a
          href={exportUrl}
          className="border border-oj-forest/30 px-4 py-2.5 font-body text-[11px] font-600 uppercase tracking-[0.16em] text-oj-forest hover:border-oj-gold hover:text-oj-gold"
        >
          Export CSV
        </a>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="max-w-xs flex-1">
          <AInput
            type="search"
            placeholder="Name, email, subject or message…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <ASelect value={status} onChange={(e) => setStatus(e.target.value)} style={{ maxWidth: 200 }}>
          <option value="">All statuses</option>
          <option value="new">New</option>
          <option value="read">Read</option>
          <option value="responded">Responded</option>
        </ASelect>
      </div>

      {items.length === 0 ? (
        <p className="py-10 text-center font-body text-sm text-oj-ink/75">No messages match.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {items.map((s) => (
            <article key={s.id} className="border border-oj-forest/15 bg-white/40">
              <button
                type="button"
                onClick={() => toggleOpen(s)}
                className="flex w-full flex-wrap items-center justify-between gap-3 px-5 py-4 text-left"
              >
                <span className="min-w-0">
                  <span className="font-body text-sm font-600 text-oj-forest">
                    {s.subject || "No subject"}
                  </span>
                  <span className="mt-0.5 block truncate font-body text-xs text-oj-ink/75">
                    {s.name} · {s.email}
                    {s.phone ? ` · ${s.phone}` : ""}
                  </span>
                </span>
                <span className="flex items-center gap-3">
                  <span className="font-body text-xs text-oj-ink/70">
                    {new Date(s.createdAt).toLocaleString("en-IN", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </span>
                  <StatusChip value={s.status} />
                </span>
              </button>

              {openId === s.id ? (
                <div className="border-t border-oj-forest/10 px-5 py-4">
                  <p className="whitespace-pre-wrap font-body text-sm font-300 leading-relaxed text-oj-ink/85">
                    {s.message}
                  </p>
                  <div className="mt-4 flex flex-col gap-2">
                    <ATextArea
                      rows={3}
                      placeholder={`Reply to ${s.name}…`}
                      value={replies[s.id] ?? ""}
                      onChange={(e) => setReplies((r) => ({ ...r, [s.id]: e.target.value }))}
                    />
                    <div className="flex flex-wrap gap-2">
                      <AButton onClick={() => void sendReply(s.id)} disabled={sending}>
                        {sending ? "Sending…" : "Send reply"}
                      </AButton>
                      {s.status !== "responded" ? (
                        <AButton tone="ghost" onClick={() => void setSubmissionStatus(s.id, "responded")}>
                          Mark responded
                        </AButton>
                      ) : null}
                      {s.status === "read" ? (
                        <AButton tone="ghost" onClick={() => void setSubmissionStatus(s.id, "new")}>
                          Mark unread
                        </AButton>
                      ) : null}
                      <AButton tone="danger" onClick={() => void remove(s.id)}>
                        Delete
                      </AButton>
                    </div>
                  </div>
                </div>
              ) : null}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
