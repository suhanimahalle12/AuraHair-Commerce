"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AButton, AField, AInput, ATextArea, StatusChip, useAdminApi } from "@/components/admin/kit";
import { useToast } from "@/components/ui/ToastProvider";

interface CategoryDoc {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  parentCategory?: string;
  image?: string;
  seoTitle?: string;
  metaDescription?: string;
  seoUrl?: string;
  status: "active" | "draft" | "hidden";
  featured: boolean;
  displayOrder: number;
  productCount: number;
  createdAt: string;
}

export default function ProductCategoriesAdminPage() {
  const api = useAdminApi();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [categories, setCategories] = useState<CategoryDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [parentFilter, setParentFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"name" | "date" | "order">("order");

  // Modal & Drawer
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<CategoryDoc | null>(null);

  // Form State
  const [autoSlug, setAutoSlug] = useState(true);
  const [form, setForm] = useState({
    name: "",
    slug: "",
    description: "",
    parentCategory: "None (Root)",
    image: "",
    seoTitle: "",
    metaDescription: "",
    seoUrl: "",
    status: "active" as CategoryDoc["status"],
    featured: false,
    displayOrder: 1,
  });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await api<{ items: CategoryDoc[] }>("/api/admin/categories");
    if (res?.items) setCategories(res.items);
    setLoading(false);
  }, [api]);

  useEffect(() => {
    void load();
  }, [load]);

  // Dashboard Stats
  const stats = useMemo(() => {
    const total = categories.length;
    const active = categories.filter((c) => c.status === "active").length;
    const inactive = categories.filter((c) => c.status !== "active").length;
    const featured = categories.filter((c) => c.featured).length;

    return { total, active, inactive, featured };
  }, [categories]);

  // Filtered & Sorted List
  const filtered = useMemo(() => {
    return categories
      .filter((c) => {
        const q = search.toLowerCase().trim();
        const matchQuery = !q || c.name.toLowerCase().includes(q) || c.slug.toLowerCase().includes(q);
        const matchStatus = statusFilter === "all" || c.status === statusFilter;
        const matchParent = parentFilter === "all" || c.parentCategory === parentFilter;
        return matchQuery && matchStatus && matchParent;
      })
      .sort((a, b) => {
        if (sortBy === "name") return a.name.localeCompare(b.name);
        if (sortBy === "date") return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        return a.displayOrder - b.displayOrder;
      });
  }, [categories, search, statusFilter, parentFilter, sortBy]);

  // Auto-slug generator
  function handleNameChange(val: string) {
    setForm((prev) => {
      const slugVal = autoSlug
        ? val
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9\s-]/g, "")
            .replace(/\s+/g, "-")
        : prev.slug;
      return { ...prev, name: val, slug: slugVal, seoTitle: prev.seoTitle || val };
    });
  }

  // Image Upload Handler (< 5MB file check)
  function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowed = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    if (!allowed.includes(file.type)) {
      toast("Invalid file type. Please upload a JPG, PNG, or WEBP image.", "error");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast("Image size exceeds 5MB limit. Please select a smaller image.", "error");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result as string;
      setForm((prev) => ({ ...prev, image: base64 }));
      toast("Category image uploaded successfully.");
    };
    reader.readAsDataURL(file);
  }

  function openCreateModal() {
    setEditingId(null);
    setAutoSlug(true);
    setForm({
      name: "",
      slug: "",
      description: "",
      parentCategory: "None (Root)",
      image: "https://images.unsplash.com/photo-1608248597260-264639906660?auto=format&fit=crop&w=400&q=80",
      seoTitle: "",
      metaDescription: "",
      seoUrl: "",
      status: "active",
      featured: false,
      displayOrder: categories.length + 1,
    });
    setIsModalOpen(true);
  }

  function openEditModal(c: CategoryDoc) {
    setEditingId(c._id);
    setAutoSlug(false);
    setForm({
      name: c.name,
      slug: c.slug,
      description: c.description ?? "",
      parentCategory: c.parentCategory ?? "None (Root)",
      image: c.image ?? "",
      seoTitle: c.seoTitle ?? c.name,
      metaDescription: c.metaDescription ?? "",
      seoUrl: c.seoUrl ?? c.slug,
      status: c.status,
      featured: c.featured,
      displayOrder: c.displayOrder ?? 1,
    });
    setIsModalOpen(true);
  }

  async function handleSave(statusOverride?: CategoryDoc["status"]) {
    if (!form.name.trim()) {
      toast("Category Name is required.", "error");
      return;
    }
    if (!form.slug.trim()) {
      toast("Category Slug is required.", "error");
      return;
    }

    setSaving(true);
    const payload = {
      ...form,
      status: statusOverride || form.status,
      seoUrl: form.seoUrl || form.slug,
    };

    if (editingId) {
      const res = await api<{ item: CategoryDoc }>(`/api/admin/categories/${editingId}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      });
      setSaving(false);
      if (res?.item) {
        toast("Category updated successfully.");
        setIsModalOpen(false);
        void load();
      }
    } else {
      const res = await api<{ item: CategoryDoc }>("/api/admin/categories", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      setSaving(false);
      if (res?.item) {
        toast("Category created successfully.");
        setIsModalOpen(false);
        void load();
      }
    }
  }

  async function toggleFeatured(c: CategoryDoc) {
    const res = await api<{ item: CategoryDoc }>(`/api/admin/categories/${c._id}`, {
      method: "PATCH",
      body: JSON.stringify({ featured: !c.featured }),
    });
    if (res?.item) {
      toast(`Category "${c.name}" featured status updated.`);
      void load();
    }
  }

  async function deleteCategory(id: string) {
    if (!confirm("Are you sure you want to delete this category?")) return;
    const res = await api<{ success: boolean }>(`/api/admin/categories/${id}`, {
      method: "DELETE",
    });
    if (res) {
      toast("Category deleted.");
      void load();
    }
  }

  const section = "border border-oj-forest/15 bg-white/40 p-6 flex flex-col gap-4";
  const h2 = "font-display text-xl font-500 text-oj-forest";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-500 text-oj-forest">Product Categories</h1>
          <p className="mt-1 font-body text-sm font-300 text-oj-ink/70">
            Manage your store&apos;s product category hierarchy, imagery, status, and search engine optimization.
          </p>
        </div>
        <AButton onClick={openCreateModal}>+ Add Category</AButton>
      </div>

      {/* Top Section Dashboard Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="border border-oj-forest/15 bg-white/40 p-5 text-center">
          <p className="font-body text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">Total Categories</p>
          <p className="mt-1.5 font-display text-3xl font-600 text-oj-forest">{stats.total}</p>
        </div>
        <div className="border border-oj-forest/15 bg-white/40 p-5 text-center">
          <p className="font-body text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">Active Categories</p>
          <p className="mt-1.5 font-display text-3xl font-600 text-emerald-700">{stats.active}</p>
        </div>
        <div className="border border-oj-forest/15 bg-white/40 p-5 text-center">
          <p className="font-body text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">Draft / Inactive</p>
          <p className="mt-1.5 font-display text-3xl font-600 text-amber-600">{stats.inactive}</p>
        </div>
        <div className="border border-oj-forest/15 bg-white/40 p-5 text-center">
          <p className="font-body text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">Featured Categories</p>
          <p className="mt-1.5 font-display text-3xl font-600 text-oj-gold">{stats.featured}</p>
        </div>
      </div>

      {/* Search, Filters, & Table Section */}
      <section className={section} aria-label="Category Management List">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            <div className="w-full sm:w-64">
              <AInput
                type="search"
                placeholder="Search category name or slug..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-md border border-oj-forest/20 bg-white/60 px-3 py-2 font-body text-sm text-oj-forest outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="draft">Draft</option>
              <option value="hidden">Hidden</option>
            </select>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as "name" | "date" | "order")}
              className="rounded-md border border-oj-forest/20 bg-white/60 px-3 py-2 font-body text-sm text-oj-forest outline-none"
            >
              <option value="order">Sort by Display Order</option>
              <option value="name">Sort by Name (A-Z)</option>
              <option value="date">Sort by Created Date</option>
            </select>
          </div>
          <p className="font-body text-xs text-oj-ink/70">
            Showing <span className="font-600 text-oj-forest">{filtered.length}</span> categories
          </p>
        </div>

        {loading ? (
          <p className="py-8 text-center font-body text-sm text-oj-ink/75" aria-busy="true">
            Loading categories…
          </p>
        ) : (
          <div className="overflow-x-auto mt-2">
            <table className="w-full text-left font-body text-sm">
              <thead>
                <tr className="border-b border-oj-forest/15">
                  <th className="px-3 py-2.5 text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">Image</th>
                  <th className="px-3 py-2.5 text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">Category Name</th>
                  <th className="px-3 py-2.5 text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">Slug</th>
                  <th className="px-3 py-2.5 text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">Parent</th>
                  <th className="px-3 py-2.5 text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">Products</th>
                  <th className="px-3 py-2.5 text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">Status</th>
                  <th className="px-3 py-2.5 text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">Featured</th>
                  <th className="px-3 py-2.5 text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">Created Date</th>
                  <th className="px-3 py-2.5 text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-oj-forest/10">
                {filtered.map((item) => (
                  <tr key={item._id} className="hover:bg-oj-gold/5 transition-colors">
                    <td className="px-3 py-3">
                      {item.image ? (
                        <div
                          className="h-10 w-10 rounded border border-oj-forest/15 bg-cover bg-center"
                          style={{ backgroundImage: `url('${item.image}')` }}
                        />
                      ) : (
                        <div className="flex h-10 w-10 items-center justify-center rounded border border-oj-forest/15 bg-oj-forest/10 font-bold text-oj-forest">
                          🌿
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-3 font-600 text-oj-forest">{item.name}</td>
                    <td className="px-3 py-3 font-mono text-xs text-oj-ink/75">{item.slug}</td>
                    <td className="px-3 py-3 text-xs text-oj-ink/70">{item.parentCategory || "None (Root)"}</td>
                    <td className="px-3 py-3 font-mono font-600 text-oj-forest">{item.productCount ?? 0}</td>
                    <td className="px-3 py-3">
                      <StatusChip value={item.status} />
                    </td>
                    <td className="px-3 py-3">
                      <button
                        type="button"
                        onClick={() => toggleFeatured(item)}
                        className={`rounded px-2.5 py-0.5 text-xs font-600 transition-colors ${
                          item.featured
                            ? "bg-oj-gold/20 text-oj-forest border border-oj-gold"
                            : "bg-gray-100 text-gray-500 hover:text-oj-forest"
                        }`}
                      >
                        {item.featured ? "★ Featured" : "☆ Standard"}
                      </button>
                    </td>
                    <td className="px-3 py-3 text-xs text-oj-ink/75">
                      {new Date(item.createdAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>
                    <td className="px-3 py-3 text-right flex items-center justify-end gap-2">
                      <AButton tone="ghost" onClick={() => setSelectedCategory(item)}>
                        View
                      </AButton>
                      <AButton tone="ghost" onClick={() => openEditModal(item)}>
                        Edit
                      </AButton>
                      <AButton tone="danger" onClick={() => deleteCategory(item._id)}>
                        Delete
                      </AButton>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-3 py-8 text-center text-oj-ink/60">
                      No categories match your search filters. Click &ldquo;+ Add Category&rdquo; to create one.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Create / Edit Category Modal */}
      {isModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto border border-oj-forest/20 bg-white p-6 shadow-2xl flex flex-col gap-6">
            <div className="flex items-center justify-between border-b border-oj-forest/15 pb-4">
              <h2 className="font-display text-2xl font-500 text-oj-forest">
                {editingId ? "Edit Category" : "Create Product Category"}
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-xl text-oj-forest/60 hover:text-oj-forest"
              >
                ✕
              </button>
            </div>

            {/* Basic Information */}
            <div className="flex flex-col gap-4">
              <h3 className="font-display text-lg font-500 text-oj-forest border-b border-oj-forest/10 pb-2">
                Basic Information
              </h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <AField label="Category Name *">
                  <AInput
                    value={form.name}
                    onChange={(e) => handleNameChange(e.target.value)}
                    placeholder="e.g. Scalp Elixirs &amp; Oils"
                  />
                </AField>
                <AField label="Slug (URL Identifier) *">
                  <AInput
                    value={form.slug}
                    onChange={(e) => {
                      setForm({ ...form, slug: e.target.value });
                      setAutoSlug(false);
                    }}
                    placeholder="scalp-elixirs-oils"
                  />
                </AField>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <AField label="Parent Category">
                  <select
                    value={form.parentCategory}
                    onChange={(e) => setForm({ ...form, parentCategory: e.target.value })}
                    className="w-full rounded-md border border-oj-forest/20 bg-white/60 px-3 py-2 font-body text-sm text-oj-forest outline-none"
                  >
                    <option value="None (Root)">None (Root Category)</option>
                    {categories.map((c) => (
                      <option key={c._id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </AField>
                <AField label="Display Order">
                  <AInput
                    type="number"
                    min={1}
                    value={form.displayOrder}
                    onChange={(e) => setForm({ ...form, displayOrder: Number(e.target.value) })}
                  />
                </AField>
              </div>

              <AField label="Category Description">
                <ATextArea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Enter a brief merchandising description for this category..."
                />
              </AField>
            </div>

            {/* Media Image Upload */}
            <div className="flex flex-col gap-4">
              <h3 className="font-display text-lg font-500 text-oj-forest border-b border-oj-forest/10 pb-2">
                Category Media
              </h3>
              <div className="flex items-center gap-4">
                {form.image ? (
                  <div
                    className="h-24 w-24 rounded border border-oj-forest/20 bg-cover bg-center shrink-0 shadow-xs"
                    style={{ backgroundImage: `url('${form.image}')` }}
                  />
                ) : (
                  <div className="flex h-24 w-24 items-center justify-center rounded border border-dashed border-oj-forest/20 bg-oj-forest/5 font-display text-2xl font-600 text-oj-forest shrink-0">
                    🌿
                  </div>
                )}

                <div className="flex flex-col gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/jpg,image/png,image/webp"
                    className="hidden"
                    onChange={handleImageUpload}
                  />
                  <div className="flex flex-wrap gap-2">
                    <AButton tone="ghost" onClick={() => fileInputRef.current?.click()}>
                      {form.image ? "Replace Image" : "Upload Image"}
                    </AButton>
                    {form.image ? (
                      <AButton tone="danger" onClick={() => setForm({ ...form, image: "" })}>
                        Remove Image
                      </AButton>
                    ) : null}
                  </div>
                  <p className="font-body text-xs text-oj-ink/70">
                    Upload JPG, PNG, WEBP up to 5MB. Image will persist in database.
                  </p>
                </div>
              </div>
            </div>

            {/* SEO Settings */}
            <div className="flex flex-col gap-4">
              <h3 className="font-display text-lg font-500 text-oj-forest border-b border-oj-forest/10 pb-2">
                Search Engine Optimization (SEO)
              </h3>
              <AField label="SEO Title">
                <AInput
                  value={form.seoTitle}
                  onChange={(e) => setForm({ ...form, seoTitle: e.target.value })}
                  placeholder={form.name || "Category SEO Title"}
                />
              </AField>
              <AField label="Meta Description">
                <ATextArea
                  rows={2}
                  value={form.metaDescription}
                  onChange={(e) => setForm({ ...form, metaDescription: e.target.value })}
                  placeholder="Meta description for search engine listings..."
                />
              </AField>
              <div className="border border-oj-forest/10 bg-white/60 p-3 rounded font-body text-xs text-oj-ink/80">
                <p className="font-600 text-oj-forest">Search Listing Preview:</p>
                <p className="text-blue-700 font-500 mt-0.5">{form.seoTitle || form.name || "Category Title"}</p>
                <p className="text-emerald-800 font-mono text-[11px]">https://ojas.atelier/category/{form.slug || "handle"}</p>
                <p className="text-oj-ink/70 mt-0.5">{form.metaDescription || "Category description snippet..."}</p>
              </div>
            </div>

            {/* Settings & Action Buttons */}
            <div className="flex flex-col gap-4 border-t border-oj-forest/15 pt-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <AField label="Status">
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as CategoryDoc["status"] })}
                    className="w-full rounded-md border border-oj-forest/20 bg-white/60 px-3 py-2 font-body text-sm text-oj-forest outline-none"
                  >
                    <option value="active">Active (Visible on storefront)</option>
                    <option value="draft">Draft (Hidden)</option>
                    <option value="hidden">Hidden from navigation</option>
                  </select>
                </AField>

                <div className="flex items-center gap-3 pt-6">
                  <label className="flex items-center gap-2 cursor-pointer font-body text-sm text-oj-forest font-600">
                    <input
                      type="checkbox"
                      checked={form.featured}
                      onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                      className="rounded border-oj-forest/20"
                    />
                    Featured Category on Homepage
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <AButton tone="ghost" onClick={() => handleSave("draft")} disabled={saving}>
                  Save as Draft
                </AButton>
                <AButton onClick={() => handleSave()} disabled={saving}>
                  {saving ? "Saving…" : editingId ? "Update Category" : "Save & Publish Category"}
                </AButton>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* Category View Drawer */}
      {selectedCategory ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="relative w-full max-w-xl border border-oj-forest/20 bg-white p-6 shadow-2xl flex flex-col gap-6">
            <div className="flex items-center justify-between border-b border-oj-forest/15 pb-4">
              <div>
                <span className="font-mono text-xs font-700 text-oj-gold uppercase tracking-wider">
                  Category Details
                </span>
                <h2 className="font-display text-2xl font-500 text-oj-forest">{selectedCategory.name}</h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCategory(null)}
                className="text-xl text-oj-forest/60 hover:text-oj-forest"
              >
                ✕
              </button>
            </div>

            <div className="flex items-center gap-4">
              {selectedCategory.image ? (
                <div
                  className="h-20 w-20 rounded border border-oj-forest/15 bg-cover bg-center shrink-0"
                  style={{ backgroundImage: `url('${selectedCategory.image}')` }}
                />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded border border-oj-forest/15 bg-oj-forest/10 font-bold text-oj-forest text-2xl shrink-0">
                  🌿
                </div>
              )}
              <div className="flex flex-col gap-1 font-body text-sm">
                <p><strong className="text-oj-forest">Slug:</strong> {selectedCategory.slug}</p>
                <p><strong className="text-oj-forest">Parent Category:</strong> {selectedCategory.parentCategory || "None (Root)"}</p>
                <p><strong className="text-oj-forest">Products Count:</strong> {selectedCategory.productCount ?? 0}</p>
                <p><strong className="text-oj-forest">Display Order:</strong> {selectedCategory.displayOrder}</p>
              </div>
            </div>

            <div className="border border-oj-forest/10 bg-white/60 p-4 rounded font-body text-sm">
              <p className="font-600 text-oj-forest mb-1">Description:</p>
              <p className="text-oj-ink/80">{selectedCategory.description || "No description provided."}</p>
            </div>

            <AButton tone="ghost" onClick={() => setSelectedCategory(null)}>
              Close Details
            </AButton>
          </div>
        </div>
      ) : null}
    </div>
  );
}
