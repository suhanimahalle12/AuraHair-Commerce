"use client";

import { useCallback, useEffect, useState } from "react";
import { AButton, AField, AInput, ASelect, ATextArea, StatusChip, useAdminApi } from "@/components/admin/kit";
import { useToast } from "@/components/ui/ToastProvider";

type Status = "open" | "pending" | "resolved" | "closed";
type Priority = "low" | "normal" | "high" | "urgent";

interface TicketRow {
  id: string;
  subject: string;
  customerName: string;
  customerEmail: string;
  priority: Priority;
  status: Status;
  messageCount: number;
  lastMessageAt: string;
  createdAt: string;
}

interface Message {
  body: string;
  visibility: "public" | "internal";
  authorEmail?: string;
  createdAt: string;
}

interface TicketDetail extends TicketRow {
  messages: Message[];
}

const PRIORITY_TONE: Record<Priority, string> = {
  low: "text-oj-ink/60",
  normal: "text-oj-forest",
  high: "text-[#B0894F]",
  urgent: "text-red-800",
};

/** Internal case log (Users & Access → Support), distinct from storefront Contact Submissions. */
export default function SupportTicketsAdminPage() {
  const api = useAdminApi();
  const { toast } = useToast();
  const [items, setItems] = useState<TicketRow[]>([]);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [detail, setDetail] = useState<TicketDetail | null>(null);
  const [reply, setReply] = useState("");
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ subject: "", customerName: "", customerEmail: "", priority: "normal" as Priority, message: "" });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (status) params.set("status", status);
    const data = await api<{ items: TicketRow[] }>(`/api/admin/support-tickets?${params}`);
    if (data) setItems(data.items);
  }, [api, query, status]);

  useEffect(() => {
    void load();
  }, [load]);

  async function openTicket(id: string) {
    if (openId === id) {
      setOpenId(null);
      setDetail(null);
      return;
    }
    setOpenId(id);
    const data = await api<{ item: TicketDetail }>(`/api/admin/support-tickets/${id}`);
    if (data) setDetail(data.item);
  }

  async function refreshDetail(id: string) {
    const data = await api<{ item: TicketDetail }>(`/api/admin/support-tickets/${id}`);
    if (data) setDetail(data.item);
  }

  async function sendReply(id: string) {
    if (reply.trim().length < 2) {
      toast("Write the reply first.", "error");
      return;
    }
    setSending(true);
    try {
      const res = await api<{ replyDelivered?: boolean }>(`/api/admin/support-tickets/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ reply: reply.trim() }),
      });
      if (res) {
        toast(res.replyDelivered ? "Reply emailed to the customer." : "Reply recorded — email transport is not configured.");
        setReply("");
        await refreshDetail(id);
        void load();
      }
    } finally {
      setSending(false);
    }
  }

  async function addNote(id: string) {
    if (note.trim().length < 2) return;
    setSending(true);
    try {
      const res = await api<{ item: TicketDetail }>(`/api/admin/support-tickets/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ note: note.trim() }),
      });
      if (res) {
        toast("Internal note added.");
        setNote("");
        await refreshDetail(id);
      }
    } finally {
      setSending(false);
    }
  }

  async function setTicketStatus(id: string, next: Status) {
    const res = await api<{ item: TicketDetail }>(`/api/admin/support-tickets/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status: next }),
    });
    if (res) {
      toast(`Marked ${next}.`);
      await refreshDetail(id);
      void load();
    }
  }

  async function remove(id: string) {
    if (!window.confirm("Delete this ticket permanently?")) return;
    const res = await api<{ deleted: boolean }>(`/api/admin/support-tickets/${id}`, { method: "DELETE" });
    if (res) {
      toast("Ticket deleted.");
      if (openId === id) {
        setOpenId(null);
        setDetail(null);
      }
      void load();
    }
  }

  async function createTicket() {
    setSaving(true);
    const res = await api<{ item: TicketDetail }>("/api/admin/support-tickets", {
      method: "POST",
      body: JSON.stringify(form),
    });
    setSaving(false);
    if (res) {
      toast("Ticket logged.");
      setCreating(false);
      setForm({ subject: "", customerName: "", customerEmail: "", priority: "normal", message: "" });
      void load();
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-500 text-oj-forest">Support tickets</h1>
          <p className="mt-1 font-body text-sm font-300 text-oj-ink/70">
            Cases logged from phone, chat or email — tracked to resolution. For storefront contact-form
            messages, see Contact Submissions.
          </p>
        </div>
        <AButton onClick={() => setCreating(true)}>New ticket</AButton>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="max-w-xs flex-1">
          <AInput type="search" placeholder="Subject, name or email…" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <ASelect value={status} onChange={(e) => setStatus(e.target.value)} style={{ maxWidth: 200 }}>
          <option value="">All statuses</option>
          <option value="open">Open</option>
          <option value="pending">Pending</option>
          <option value="resolved">Resolved</option>
          <option value="closed">Closed</option>
        </ASelect>
      </div>

      {items.length === 0 ? (
        <p className="py-10 text-center font-body text-sm text-oj-ink/75">No tickets logged yet.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {items.map((t) => (
            <article key={t.id} className="border border-oj-forest/15 bg-white/40">
              <button
                type="button"
                onClick={() => void openTicket(t.id)}
                className="flex w-full flex-wrap items-center justify-between gap-3 px-5 py-4 text-left"
              >
                <span className="min-w-0">
                  <span className="font-body text-sm font-600 text-oj-forest">{t.subject}</span>
                  <span className="mt-0.5 block truncate font-body text-xs text-oj-ink/75">
                    {t.customerName} · {t.customerEmail} · {t.messageCount} message{t.messageCount === 1 ? "" : "s"}
                  </span>
                </span>
                <span className="flex items-center gap-3">
                  <span className={`font-body text-[11px] font-700 uppercase tracking-[0.1em] ${PRIORITY_TONE[t.priority]}`}>
                    {t.priority}
                  </span>
                  <span className="font-body text-xs text-oj-ink/70">
                    {new Date(t.lastMessageAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                  </span>
                  <StatusChip value={t.status} />
                </span>
              </button>

              {openId === t.id && detail ? (
                <div className="border-t border-oj-forest/10 px-5 py-4">
                  <div className="flex flex-col gap-3">
                    {detail.messages.map((m, i) => (
                      <div
                        key={i}
                        className={`border px-4 py-3 ${m.visibility === "internal" ? "border-oj-gold/40 bg-oj-gold/5" : "border-oj-forest/10 bg-white/60"}`}
                      >
                        <div className="mb-1 flex items-center justify-between font-body text-[11px] text-oj-ink/60">
                          <span>{m.visibility === "internal" ? `Internal note · ${m.authorEmail ?? "admin"}` : `Reply · ${m.authorEmail ?? "admin"}`}</span>
                          <span>{new Date(m.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</span>
                        </div>
                        <p className="whitespace-pre-wrap font-body text-sm font-300 leading-relaxed text-oj-ink/85">{m.body}</p>
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-2">
                      <span className="font-body text-[10px] font-700 uppercase tracking-[0.18em] text-oj-forest">Reply to customer (emailed)</span>
                      <ATextArea rows={3} value={reply} onChange={(e) => setReply(e.target.value)} placeholder={`Reply to ${t.customerName}…`} />
                      <AButton onClick={() => void sendReply(t.id)} disabled={sending}>
                        {sending ? "Sending…" : "Send reply"}
                      </AButton>
                    </div>
                    <div className="flex flex-col gap-2">
                      <span className="font-body text-[10px] font-700 uppercase tracking-[0.18em] text-oj-forest">Internal note (not sent)</span>
                      <ATextArea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note for the team…" />
                      <AButton tone="ghost" onClick={() => void addNote(t.id)} disabled={sending}>
                        Add note
                      </AButton>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {(["open", "pending", "resolved", "closed"] as Status[])
                      .filter((s) => s !== t.status)
                      .map((s) => (
                        <AButton key={s} tone="ghost" onClick={() => void setTicketStatus(t.id, s)}>
                          Mark {s}
                        </AButton>
                      ))}
                    <AButton tone="danger" onClick={() => void remove(t.id)}>
                      Delete
                    </AButton>
                  </div>
                </div>
              ) : null}
            </article>
          ))}
        </div>
      )}

      {creating ? (
        <div className="fixed inset-0 z-[85] flex items-center justify-center bg-oj-forest-deep/40 backdrop-blur-[2px]" role="dialog" aria-modal="true">
          <div className="w-full max-w-lg border border-oj-forest/15 bg-oj-cream p-6 shadow-2xl">
            <h2 className="font-display text-xl font-500 text-oj-forest">Log a support ticket</h2>
            <div className="mt-4 flex flex-col gap-4">
              <AField label="Subject">
                <AInput value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
              </AField>
              <div className="grid grid-cols-2 gap-4">
                <AField label="Customer name">
                  <AInput value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} />
                </AField>
                <AField label="Customer email">
                  <AInput type="email" value={form.customerEmail} onChange={(e) => setForm({ ...form, customerEmail: e.target.value })} />
                </AField>
              </div>
              <AField label="Priority">
                <ASelect value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })}>
                  <option value="low">Low</option>
                  <option value="normal">Normal</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </ASelect>
              </AField>
              <AField label="Case details">
                <ATextArea rows={4} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
              </AField>
            </div>
            <div className="mt-5 flex justify-end gap-3">
              <AButton tone="ghost" onClick={() => setCreating(false)}>Cancel</AButton>
              <AButton
                onClick={() => void createTicket()}
                disabled={saving || !form.subject || !form.customerName || !form.customerEmail || form.message.length < 2}
              >
                {saving ? "Saving…" : "Log ticket"}
              </AButton>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
