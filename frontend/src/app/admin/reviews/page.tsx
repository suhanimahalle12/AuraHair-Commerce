"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AButton, ASelect, ATextArea, StatusChip, useAdminApi } from "@/components/admin/kit";
import { useToast } from "@/components/ui/ToastProvider";

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- admin documents
type Doc = Record<string, any>;

function ReviewsTab() {
  const api = useAdminApi();
  const { toast } = useToast();
  const [items, setItems] = useState<Doc[]>([]);
  const [status, setStatus] = useState("pending");

  const load = useCallback(async () => {
    const data = await api<{ items: Doc[] }>(`/api/admin/reviews${status ? `?status=${status}` : ""}`);
    if (data) setItems(data.items);
  }, [api, status]);

  useEffect(() => {
    void load();
  }, [load]);

  async function moderate(id: string, next: string) {
    const res = await api<{ item: Doc }>(`/api/admin/reviews/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status: next }),
    });
    if (res) {
      toast(`Review ${next} — product rating recomputed.`);
      void load();
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <ASelect value={status} onChange={(e) => setStatus(e.target.value)} style={{ maxWidth: 200 }}>
        <option value="">All reviews</option>
        <option value="pending">Pending</option>
        <option value="approved">Approved</option>
        <option value="featured">Featured</option>
        <option value="rejected">Rejected</option>
      </ASelect>
      {items.length === 0 ? (
        <p className="py-8 text-center font-body text-sm text-oj-ink/75">Nothing to moderate.</p>
      ) : (
        items.map((r) => (
          <article key={r._id} className="border border-oj-forest/15 bg-white/40 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="font-body text-sm font-600 text-oj-forest">
                {"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)} · {r.title || "Untitled"}
              </p>
              <StatusChip value={r.status} />
            </div>
            <p className="mt-2 font-body text-sm text-oj-ink/85">{r.body}</p>
            <p className="mt-2 font-body text-xs text-oj-ink/75">
              {r.authorName} on <span className="text-oj-forest">{r.product?.name ?? "deleted product"}</span>
              {r.verifiedPurchase ? " · verified purchase" : ""}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {r.status !== "approved" ? <AButton tone="ghost" onClick={() => void moderate(r._id, "approved")}>Approve</AButton> : null}
              {r.status !== "featured" ? <AButton tone="ghost" onClick={() => void moderate(r._id, "featured")}>Feature</AButton> : null}
              {r.status !== "rejected" ? <AButton tone="danger" onClick={() => void moderate(r._id, "rejected")}>Reject</AButton> : null}
            </div>
          </article>
        ))
      )}
    </div>
  );
}

function QATab() {
  const api = useAdminApi();
  const { toast } = useToast();
  const [items, setItems] = useState<Doc[]>([]);
  const [status, setStatus] = useState("pending");
  const [answers, setAnswers] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    const data = await api<{ items: Doc[] }>(`/api/admin/qa${status ? `?status=${status}` : ""}`);
    if (data) setItems(data.items);
  }, [api, status]);

  useEffect(() => {
    void load();
  }, [load]);

  async function act(id: string, action: "answer" | "reject") {
    const res = await api<{ item: Doc }>(`/api/admin/qa/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ action, ...(action === "answer" ? { answer: answers[id] ?? "" } : {}) }),
    });
    if (res) {
      toast(action === "answer" ? "Answer published live." : "Question rejected.");
      void load();
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <ASelect value={status} onChange={(e) => setStatus(e.target.value)} style={{ maxWidth: 200 }}>
        <option value="">All questions</option>
        <option value="pending">Pending</option>
        <option value="published">Published</option>
        <option value="rejected">Rejected</option>
      </ASelect>
      {items.length === 0 ? (
        <p className="py-8 text-center font-body text-sm text-oj-ink/75">No questions here.</p>
      ) : (
        items.map((t) => (
          <article key={t._id} className="border border-oj-forest/15 bg-white/40 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="font-body text-sm font-600 text-oj-forest">Q · {t.question?.body}</p>
              <StatusChip value={t.status} />
            </div>
            <p className="mt-1 font-body text-xs text-oj-ink/75">
              {t.question?.authorName} on <span className="text-oj-forest">{t.product?.name ?? "deleted product"}</span>
            </p>
            {(t.answers ?? []).map((a: Doc, i: number) => (
              <p key={i} className="mt-2 border-l-2 border-oj-gold pl-3 font-body text-sm text-oj-ink/80">
                {a.body}
              </p>
            ))}
            {t.status === "pending" ? (
              <div className="mt-3 flex flex-col gap-2">
                <ATextArea
                  rows={2}
                  placeholder="Write the atelier's answer…"
                  value={answers[t._id] ?? ""}
                  onChange={(e) => setAnswers({ ...answers, [t._id]: e.target.value })}
                />
                <div className="flex gap-2">
                  <AButton onClick={() => void act(t._id, "answer")} disabled={(answers[t._id] ?? "").trim().length < 2}>
                    Publish answer
                  </AButton>
                  <AButton tone="danger" onClick={() => void act(t._id, "reject")}>
                    Reject
                  </AButton>
                </div>
              </div>
            ) : null}
          </article>
        ))
      )}
    </div>
  );
}

function ReviewsAdminPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlTab = searchParams.get("tab") === "qa" ? "qa" : "reviews";
  const [tab, setTabState] = useState<"reviews" | "qa">(urlTab);

  // Keep the tab in sync with ?tab= so the sidebar dropdown can deep-link here.
  useEffect(() => setTabState(urlTab), [urlTab]);

  function setTab(t: "reviews" | "qa") {
    setTabState(t);
    router.replace(`/admin/reviews?tab=${t}`, { scroll: false });
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-3xl font-500 text-oj-forest">Reviews & Q&A</h1>
        <p className="mt-1 font-body text-sm font-300 text-oj-ink/70">
          Nothing appears on the storefront until it clears this desk.
        </p>
      </div>
      <div className="flex gap-2">
        {(["reviews", "qa"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`border px-5 py-2.5 font-body text-[11px] font-600 uppercase tracking-[0.16em] transition-colors ${
              tab === t ? "border-oj-gold bg-oj-gold/10 text-oj-forest" : "border-oj-forest/20 text-oj-ink/75 hover:text-oj-gold"
            }`}
          >
            {t === "reviews" ? "Reviews" : "Questions"}
          </button>
        ))}
      </div>
      {tab === "reviews" ? <ReviewsTab /> : <QATab />}
    </div>
  );
}

export default function ReviewsAdminPage() {
  return (
    <Suspense>
      <ReviewsAdminPageInner />
    </Suspense>
  );
}
