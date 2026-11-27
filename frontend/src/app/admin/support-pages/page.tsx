"use client";

import { useCallback, useEffect, useState } from "react";
import { AButton, AField, AInput, StatusChip, useAdminApi } from "@/components/admin/kit";
import { RichText } from "@/components/admin/RichText";
import { useToast } from "@/components/ui/ToastProvider";

interface SupportPageItem {
  _id: string;
  title: string;
  slug: string;
  content: string;
  status: "published" | "draft";
  featuredImage?: string;
  author?: string;
  publishedAt?: string;
  seo?: {
    metaTitle?: string;
    metaDescription?: string;
    secondaryKeywords?: string[];
    keywords?: string[];
  };
  updatedAt: string;
}

export default function AdminSupportPagesCMS() {
  const api = useAdminApi();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<SupportPageItem[]>([]);
  const [counts, setCounts] = useState({ total: 0, published: 0, draft: 0 });

  // Filters
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Create / Edit Modal State
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    title: "",
    slug: "",
    content: "",
    status: "published" as "published" | "draft",
    featuredImage: "",
    author: "OJAS Editorial Team",
    publishedAt: new Date().toISOString().split("T")[0],
    seoTitle: "",
    metaDescription: "",
    keywords: "",
  });

  // Preview Modal State
  const [previewPage, setPreviewPage] = useState<SupportPageItem | null>(null);

  // Fetch Pages
  const loadPages = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (statusFilter !== "all") params.set("status", statusFilter);
    if (search.trim()) params.set("q", search.trim());

    try {
      const data = await api<{ items: SupportPageItem[]; counts: { total: number; published: number; draft: number } }>(
        `/api/admin/support-pages?${params.toString()}`
      );
      setItems(data.items || []);
      setCounts(data.counts || { total: 0, published: 0, draft: 0 });
    } catch {
      toast("Failed to load support pages.", "error");
    } finally {
      setLoading(false);
    }
  }, [api, search, statusFilter, toast]);

  useEffect(() => {
    void loadPages();
  }, [loadPages]);

  // Open Create Modal
  function openCreateModal() {
    setEditingId(null);
    setForm({
      title: "",
      slug: "",
      content: "",
      status: "published",
      featuredImage: "",
      author: "OJAS Editorial Team",
      publishedAt: new Date().toISOString().split("T")[0],
      seoTitle: "",
      metaDescription: "",
      keywords: "",
    });
    setIsFormOpen(true);
  }

  // Open Edit Modal
  function openEditModal(page: SupportPageItem) {
    setEditingId(page._id);
    const pubDate = page.publishedAt
      ? new Date(page.publishedAt).toISOString().split("T")[0]
      : new Date().toISOString().split("T")[0];

    setForm({
      title: page.title,
      slug: page.slug,
      content: page.content || "",
      status: page.status || "published",
      featuredImage: page.featuredImage || "",
      author: page.author || "OJAS Editorial Team",
      publishedAt: pubDate,
      seoTitle: page.seo?.metaTitle || "",
      metaDescription: page.seo?.metaDescription || "",
      keywords: page.seo?.secondaryKeywords?.join(", ") || page.seo?.keywords?.join(", ") || "",
    });
    setIsFormOpen(true);
  }

  // Auto-slugify on title change if creating new
  function handleTitleChange(newTitle: string) {
    setForm((prev) => {
      const slugVal = editingId ? prev.slug : newTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
      const autoSeoTitle = editingId ? prev.seoTitle : `${newTitle} | OJAS`;
      return {
        ...prev,
        title: newTitle,
        slug: slugVal,
        seoTitle: autoSeoTitle,
      };
    });
  }

  // Save Page Handler
  async function handleSavePage(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim()) {
      toast("Page title is required.", "error");
      return;
    }

    setSubmitting(true);
    try {
      if (editingId) {
        await api(`/api/admin/support-pages/${editingId}`, {
          method: "PATCH",
          body: JSON.stringify(form),
        });
        toast("Support page updated successfully.");
      } else {
        await api("/api/admin/support-pages", {
          method: "POST",
          body: JSON.stringify(form),
        });
        toast("New support page created successfully.");
      }
      setIsFormOpen(false);
      void loadPages();
    } catch {
      toast("Failed to save support page.", "error");
    } finally {
      setSubmitting(false);
    }
  }

  // Toggle Publish Status
  async function handleToggleStatus(page: SupportPageItem) {
    const newStatus = page.status === "published" ? "draft" : "published";
    try {
      await api(`/api/admin/support-pages/${page._id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: newStatus }),
      });
      toast(`Page status changed to ${newStatus}.`);
      void loadPages();
    } catch {
      toast("Could not update status.", "error");
    }
  }

  // Delete Page Handler
  async function handleDeletePage(id: string) {
    if (!confirm("Are you sure you want to delete this support page?")) return;
    try {
      await api(`/api/admin/support-pages/${id}`, { method: "DELETE" });
      toast("Support page deleted.");
      void loadPages();
    } catch {
      toast("Failed to delete support page.", "error");
    }
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      {/* Header & Metrics */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-oj-forest/15 pb-6">
        <div>
          <p className="font-body text-xs font-600 uppercase tracking-widest text-oj-gold">Support CMS</p>
          <h1 className="font-display text-3xl font-500 text-oj-forest mt-1">Support Pages &amp; Policies CMS</h1>
          <p className="font-body text-xs text-oj-ink/70 mt-1">
            Create, edit, publish, and manage all customer support pages and policies live on the storefront.
          </p>
        </div>

        <AButton onClick={openCreateModal} variant="primary">
          + Create Support Page
        </AButton>
      </div>

      {/* Metrics Top Section */}
      <div className="grid gap-4 sm:grid-cols-3 font-body">
        <div className="border border-oj-forest/15 bg-white p-5 shadow-xs">
          <p className="text-[11px] font-600 uppercase tracking-wider text-oj-forest/70">Total Pages</p>
          <p className="font-display text-3xl font-500 text-oj-forest mt-1">{counts.total}</p>
        </div>
        <div className="border border-emerald-200 bg-emerald-50/50 p-5 shadow-xs">
          <p className="text-[11px] font-600 uppercase tracking-wider text-emerald-800">Published Live</p>
          <p className="font-display text-3xl font-500 text-emerald-900 mt-1">{counts.published}</p>
        </div>
        <div className="border border-amber-200 bg-amber-50/50 p-5 shadow-xs">
          <p className="text-[11px] font-600 uppercase tracking-wider text-amber-800">Drafts</p>
          <p className="font-display text-3xl font-500 text-amber-900 mt-1">{counts.draft}</p>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-wrap items-center justify-between gap-4 border border-oj-forest/15 bg-white p-4 font-body text-xs">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search pages by title or slug…"
            className="rounded border border-oj-forest/20 px-3 py-2 text-xs text-oj-ink outline-none focus:border-oj-gold w-64"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded border border-oj-forest/20 px-3 py-2 text-xs text-oj-ink outline-none focus:border-oj-gold"
          >
            <option value="all">All Statuses</option>
            <option value="published">Published Only</option>
            <option value="draft">Drafts Only</option>
          </select>
        </div>
      </div>

      {/* Pages Table */}
      {loading ? (
        <p className="py-8 text-center font-body text-xs text-oj-ink/60">Loading support pages…</p>
      ) : items.length === 0 ? (
        <div className="border border-oj-forest/15 bg-white p-12 text-center font-body">
          <p className="text-sm font-500 text-oj-forest">No support pages found.</p>
          <p className="text-xs text-oj-ink/60 mt-1">Create your first policy or support page to publish live.</p>
        </div>
      ) : (
        <div className="border border-oj-forest/15 bg-white overflow-x-auto shadow-xs">
          <table className="w-full text-left font-body text-xs">
            <thead className="border-b border-oj-forest/15 bg-oj-cream/50 text-[10px] uppercase tracking-wider text-oj-forest">
              <tr>
                <th className="p-3.5">Page Title</th>
                <th className="p-3.5">URL Slug</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5">Author</th>
                <th className="p-3.5">Last Updated</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-oj-forest/10 text-oj-ink">
              {items.map((page) => (
                <tr key={page._id} className="hover:bg-oj-cream/30 transition-colors">
                  <td className="p-3.5">
                    <p className="font-600 text-oj-forest text-sm">{page.title}</p>
                  </td>
                  <td className="p-3.5 font-mono text-oj-ink/75">
                    /policies/{page.slug}
                  </td>
                  <td className="p-3.5">
                    <StatusChip value={page.status} />
                  </td>
                  <td className="p-3.5 text-oj-ink/80">{page.author || "Editorial"}</td>
                  <td className="p-3.5 text-oj-ink/75">
                    {new Date(page.updatedAt).toLocaleDateString("en-IN", { dateStyle: "medium" })}
                  </td>
                  <td className="p-3.5 text-right font-600">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setPreviewPage(page)}
                        className="text-oj-forest hover:text-oj-gold underline"
                      >
                        Preview
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(page)}
                        className="text-oj-forest hover:text-oj-gold underline"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleToggleStatus(page)}
                        className="text-oj-gold hover:underline"
                      >
                        {page.status === "published" ? "Unpublish" : "Publish"}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeletePage(page._id)}
                        className="text-red-700 hover:underline"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create / Edit Page Drawer */}
      {isFormOpen ? (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs">
          <div className="relative w-full max-w-2xl bg-white p-6 shadow-2xl overflow-y-auto font-body text-xs flex flex-col gap-5">
            <div className="flex items-center justify-between border-b border-oj-forest/15 pb-4">
              <h2 className="font-display text-2xl font-500 text-oj-forest">
                {editingId ? "Edit Support Page" : "Create Support Page"}
              </h2>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="text-xl text-oj-forest/60 hover:text-oj-forest"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSavePage} className="flex flex-col gap-5">
              <AField label="Page Title *">
                <AInput
                  value={form.title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  placeholder="e.g. Terms of Service or Product Authenticity Policy"
                />
              </AField>

              <div className="grid gap-4 sm:grid-cols-2">
                <AField label="URL Slug (Handle) *">
                  <AInput
                    value={form.slug}
                    onChange={(e) => setForm({ ...form, slug: e.target.value })}
                    placeholder="e.g. authenticity"
                  />
                </AField>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <AField label="Publish Status">
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as "published" | "draft" })}
                    className="w-full rounded border border-oj-forest/20 bg-white p-2.5 text-xs outline-none focus:border-oj-gold"
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                  </select>
                </AField>

                <AField label="Publish Date">
                  <input
                    type="date"
                    value={form.publishedAt}
                    onChange={(e) => setForm({ ...form, publishedAt: e.target.value })}
                    className="w-full rounded border border-oj-forest/20 bg-white p-2 text-xs outline-none focus:border-oj-gold text-oj-ink"
                  />
                </AField>

                <AField label="Author Name">
                  <AInput
                    value={form.author}
                    onChange={(e) => setForm({ ...form, author: e.target.value })}
                    placeholder="e.g. OJAS Editorial Team"
                  />
                </AField>
              </div>

              <AField label="Featured Image URL (Optional)">
                <AInput
                  value={form.featuredImage}
                  onChange={(e) => setForm({ ...form, featuredImage: e.target.value })}
                  placeholder="https://..."
                />
              </AField>

              <AField label="Page Content (Rich Text Editor) *">
                <RichText
                  value={form.content}
                  onChange={(content) => setForm((prev) => ({ ...prev, content }))}
                  minHeight={280}
                />
              </AField>

              {/* SEO Settings Sub-section */}
              <div className="border border-oj-forest/15 bg-oj-cream/30 p-4 flex flex-col gap-4 rounded">
                <h3 className="font-display text-lg font-500 text-oj-forest border-b border-oj-forest/10 pb-2">
                  SEO &amp; Meta Information
                </h3>
                <AField label="SEO Title Tag">
                  <AInput
                    value={form.seoTitle}
                    onChange={(e) => setForm({ ...form, seoTitle: e.target.value })}
                    placeholder="Page Title | OJAS — Ayurvedic Atelier"
                  />
                </AField>
                <AField label="Meta Description">
                  <textarea
                    rows={2}
                    value={form.metaDescription}
                    onChange={(e) => setForm({ ...form, metaDescription: e.target.value })}
                    placeholder="Search engine summary of this policy page..."
                    className="w-full rounded border border-oj-forest/20 bg-white p-2.5 text-xs outline-none focus:border-oj-gold"
                  />
                </AField>
                <AField label="Keywords (Comma separated)">
                  <AInput
                    value={form.keywords}
                    onChange={(e) => setForm({ ...form, keywords: e.target.value })}
                    placeholder="ayurvedic haircare, returns, shipping, policy"
                  />
                </AField>
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-oj-forest/15 pt-4">
                <AButton type="button" variant="secondary" onClick={() => setIsFormOpen(false)}>
                  Cancel
                </AButton>
                <AButton type="submit" variant="primary" disabled={submitting}>
                  {submitting ? "Saving…" : "Save Support Page"}
                </AButton>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Storefront Layout Preview Modal */}
      {previewPage ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="relative w-full max-w-3xl border border-oj-forest/20 bg-oj-cream p-8 shadow-2xl flex flex-col gap-6 text-left font-body">
            <div className="flex items-center justify-between border-b border-oj-forest/15 pb-4">
              <span className="font-mono text-xs font-700 text-oj-gold uppercase tracking-wider">
                Storefront Live Preview · /policies/{previewPage.slug}
              </span>
              <button
                type="button"
                onClick={() => setPreviewPage(null)}
                className="text-xl text-oj-forest/60 hover:text-oj-forest"
              >
                ✕
              </button>
            </div>

            <div>
              <p className="font-body text-xs uppercase tracking-widest text-oj-gold">Policy</p>
              <h1 className="font-display text-4xl font-500 text-oj-forest mt-1">{previewPage.title}</h1>
              <p className="font-body text-xs text-oj-ink/60 mt-1">Written by {previewPage.author || "OJAS Editorial Team"}</p>
            </div>

            {previewPage.featuredImage ? (
              <div
                className="h-48 w-full bg-cover bg-center rounded border border-oj-forest/10"
                style={{ backgroundImage: `url('${previewPage.featuredImage}')` }}
              />
            ) : null}

            <div
              className="flex flex-col gap-4 font-body text-sm text-oj-ink/85 leading-relaxed [&_h2]:font-display [&_h2]:text-xl [&_h2]:text-oj-forest"
              dangerouslySetInnerHTML={{ __html: previewPage.content }}
            />

            <p className="border-t border-oj-forest/10 pt-4 text-xs text-oj-ink/60">
              Last updated {new Date(previewPage.updatedAt).toLocaleDateString("en-IN", { dateStyle: "long" })}
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
