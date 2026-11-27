"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  AButton,
  AField,
  AInput,
  ASelect,
  ATextArea,
  AToggle,
  RupeeInput,
  StatusChip,
  TagInput,
  useAdminApi,
} from "@/components/admin/kit";
import { ImagesEditor, type EditableImage } from "@/components/admin/ImagesEditor";
import { ProductPicker } from "@/components/admin/ProductPicker";
import { RichText } from "@/components/admin/RichText";
import { SeoFields } from "@/components/admin/SeoFields";
import { BottleIllustration } from "@/components/ui/BottleIllustration";
import { useToast } from "@/components/ui/ToastProvider";
import { formatPaise } from "@/lib/money";

const FORMAT_LABELS: Record<string, string> = {
  oil: "Hair oil",
  shampoo: "Cleanser",
  serum: "Serum",
  "scalp-treatment": "Scalp treatment",
  "hair-mask": "Masque",
};

const FORMAT_ACCENTS: Record<string, string> = {
  oil: "#2E4034",
  shampoo: "#5C6E5A",
  serum: "#C6A667",
  "scalp-treatment": "#4A5E48",
  "hair-mask": "#3a463e",
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- admin document editing
type Doc = Record<string, any>;

const FORMATS = ["oil", "shampoo", "serum", "scalp-treatment", "hair-mask"];
const HAIR_TYPES = ["straight", "wavy", "curly", "coily", "all"];

function emptyProduct(): Doc {
  return {
    name: "",
    status: "draft",
    format: "oil",
    shortDescription: "",
    description: "",
    benefits: [],
    howToUse: "",
    fullIngredientsList: "",
    hairTypes: ["all"],
    ingredients: [],
    concerns: [],
    collections: [],
    relatedProducts: [],
    variants: [{ sku: "", label: "", pricePaise: 200_000, stockOnHand: 0, isDefault: true }],
    images: [],
    subscription: { enabled: false, discountBps: 0 },
    seo: {},
  };
}

function VariantsEditor({ variants, onChange }: { variants: Doc[]; onChange: (v: Doc[]) => void }) {
  function patch(i: number, p: Doc) {
    onChange(variants.map((v, j) => (j === i ? { ...v, ...p } : v)));
  }
  return (
    <div className="flex flex-col gap-3">
      <span className="font-body text-[10px] font-700 uppercase tracking-[0.18em] text-oj-forest">
        Variants (sizes)
      </span>
      {variants.map((v, i) => (
        <div key={i} className="grid grid-cols-2 gap-3 border border-oj-forest/15 bg-white/50 p-3 sm:grid-cols-6">
          <AField label="SKU">
            <AInput value={v.sku ?? ""} onChange={(e) => patch(i, { sku: e.target.value.toUpperCase() })} />
          </AField>
          <AField label="Label">
            <AInput value={v.label ?? ""} onChange={(e) => patch(i, { label: e.target.value })} />
          </AField>
          <AField label="Price (₹)">
            <RupeeInput valuePaise={v.pricePaise} onChange={(p) => patch(i, { pricePaise: p ?? 0 })} />
          </AField>
          <AField label="Compare-at (₹)">
            <RupeeInput valuePaise={v.compareAtPricePaise} onChange={(p) => patch(i, { compareAtPricePaise: p })} />
          </AField>
          <AField label="Stock">
            <AInput type="number" min={0} value={v.stockOnHand ?? 0} onChange={(e) => patch(i, { stockOnHand: Number(e.target.value) })} />
          </AField>
          <div className="flex flex-col justify-end gap-1.5 pb-1">
            <AToggle
              label="Default"
              checked={Boolean(v.isDefault)}
              onChange={(checked) =>
                onChange(variants.map((row, j) => ({ ...row, isDefault: checked ? j === i : row.isDefault && j !== i ? true : false })))
              }
            />
            <button type="button" onClick={() => onChange(variants.filter((_, j) => j !== i))} disabled={variants.length <= 1} className="text-left font-body text-[11px] text-red-900 disabled:opacity-30">
              Remove
            </button>
          </div>
        </div>
      ))}
      <AButton tone="ghost" onClick={() => onChange([...variants, { sku: "", label: "", pricePaise: 200_000, stockOnHand: 0 }])}>
        Add variant
      </AButton>
    </div>
  );
}

export default function ProductsAdminPage() {
  const api = useAdminApi();
  const { toast } = useToast();
  const [items, setItems] = useState<Doc[]>([]);
  const [status, setStatus] = useState("");
  // Seeded from ?q= so the admin topbar's global search lands here pre-filtered.
  const [query, setQuery] = useState(() =>
    typeof window === "undefined" ? "" : (new URLSearchParams(window.location.search).get("q") ?? ""),
  );
  const [editing, setEditing] = useState<Doc | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (status) params.set("status", status);
    const data = await api<{ items: Doc[] }>(`/api/admin/products?${params}`);
    if (data) setItems(data.items);
  }, [api, query, status]);

  useEffect(() => {
    void load();
  }, [load]);

  // Sidebar's "Create Product" deep-links here with ?new=1 so it opens
  // straight into a blank editor instead of just landing on the list.
  useEffect(() => {
    if (typeof window !== "undefined" && new URLSearchParams(window.location.search).get("new") === "1") {
      setEditing(emptyProduct());
    }
  }, []);

  async function openEditor(id?: string) {
    if (!id) return setEditing(emptyProduct());
    const data = await api<{ item: Doc }>(`/api/admin/products/${id}`);
    if (data) setEditing(data.item);
  }

  async function save() {
    if (!editing) return;
    setSaving(true);
    const { _id, ...doc } = editing;
    const payload = {
      name: doc.name,
      status: doc.status,
      format: doc.format,
      shortDescription: doc.shortDescription ?? "",
      description: doc.description ?? "",
      benefits: doc.benefits ?? [],
      howToUse: doc.howToUse ?? "",
      fullIngredientsList: doc.fullIngredientsList ?? "",
      hairTypes: doc.hairTypes?.length ? doc.hairTypes : ["all"],
      ingredients: (doc.ingredients ?? []).map(String),
      concerns: (doc.concerns ?? []).map(String),
      collections: (doc.collections ?? []).map(String),
      relatedProducts: (doc.relatedProducts ?? []).map(String),
      variants: (doc.variants ?? []).map((v: Doc) => ({
        sku: v.sku,
        label: v.label,
        pricePaise: v.pricePaise,
        compareAtPricePaise: v.compareAtPricePaise ?? null,
        stockOnHand: v.stockOnHand ?? 0,
        isDefault: Boolean(v.isDefault),
      })),
      images: (doc.images ?? []).map((img: EditableImage, i: number) => ({ url: img.url, alt: img.alt ?? "", order: i })),
      subscription: doc.subscription ?? { enabled: false, discountBps: 0 },
      seo: doc.seo ?? {},
    };
    const result = await api<{ item: Doc }>(
      _id ? `/api/admin/products/${_id}` : "/api/admin/products",
      { method: _id ? "PATCH" : "POST", body: JSON.stringify(payload) },
    );
    setSaving(false);
    if (result) {
      toast(_id ? "Product saved — live on the storefront." : "Product created.");
      setEditing(null);
      void load();
    }
  }

  async function archive(id: string) {
    if (!window.confirm("Archive this product? It disappears from the storefront but history stays.")) return;
    const result = await api<{ ok: boolean }>(`/api/admin/products/${id}`, { method: "DELETE" });
    if (result) {
      toast("Product archived.");
      void load();
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-500 text-oj-forest">Products</h1>
          <p className="mt-1 font-body text-sm font-300 text-oj-ink/70">
            The catalog: variants, pricing, imagery, stock — edits go live immediately.
          </p>
        </div>
        <Link href="/admin/products/create">
          <AButton>+ Create Product</AButton>
        </Link>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="max-w-xs flex-1">
          <AInput type="search" placeholder="Search name, slug, SKU…" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <ASelect value={status} onChange={(e) => setStatus(e.target.value)} style={{ maxWidth: 180 }}>
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="draft">Draft</option>
          <option value="archived">Archived</option>
        </ASelect>
      </div>

      <div className="overflow-x-auto border border-oj-forest/15 bg-white/40">
        <table className="w-full min-w-[760px] text-left">
          <thead>
            <tr className="border-b border-oj-forest/15">
              {["Product", "Format", "From", "Stock", "Rating", "Sold", "Status", ""].map((h, i) => (
                <th key={i} className="px-4 py-3 font-body text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {items.map((p) => {
              const stock = (p.variants ?? []).reduce((n: number, v: Doc) => n + (v.stockOnHand ?? 0), 0);
              return (
                <tr key={p._id} className="border-b border-oj-forest/10 last:border-0">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {p.images?.[0]?.url ? (
                        <div className="relative h-11 w-9 shrink-0 overflow-hidden bg-oj-sand/40">
                          <Image src={p.images[0].url} alt="" fill sizes="36px" className="object-cover" />
                        </div>
                      ) : (
                        <div className="relative h-11 w-9 shrink-0 flex items-end justify-center bg-oj-sand/20 rounded-md pb-1 scale-[0.8]">
                          <BottleIllustration
                            accent={FORMAT_ACCENTS[p.format] ?? "#1F3B2E"}
                            nameDisplay={p.name.split(" ")[0] ?? p.name}
                            subtitleDisplay={FORMAT_LABELS[p.format] ?? p.format}
                            size="sm"
                          />
                        </div>
                      )}
                      <span className="font-body text-sm font-600 text-oj-forest">{p.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-body text-xs text-oj-ink/70">{p.format}</td>
                  <td className="px-4 py-3 font-body text-sm">{formatPaise(p.minPricePaise ?? 0)}</td>
                  <td className="px-4 py-3 font-body text-sm">{stock}</td>
                  <td className="px-4 py-3 font-body text-xs text-oj-ink/70">
                    {p.ratingCount > 0 ? `${p.ratingAvg?.toFixed(1)} (${p.ratingCount})` : "—"}
                  </td>
                  <td className="px-4 py-3 font-body text-sm">{p.soldCount ?? 0}</td>
                  <td className="px-4 py-3">
                    <StatusChip value={p.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-2">
                      <AButton tone="ghost" onClick={() => void openEditor(p._id)}>
                        Edit
                      </AButton>
                      {p.status !== "archived" ? (
                        <AButton tone="danger" onClick={() => void archive(p._id)}>
                          Archive
                        </AButton>
                      ) : null}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {editing ? (
        <div className="fixed inset-0 z-[85] flex justify-end bg-oj-forest-deep/40 backdrop-blur-[2px]" role="dialog" aria-modal="true">
          <div className="flex h-full w-full max-w-3xl flex-col bg-oj-cream shadow-2xl">
            <div className="flex items-center justify-between border-b border-oj-forest/15 px-6 py-4">
              <h2 className="font-display text-xl font-500 text-oj-forest">
                {editing._id ? "Edit product" : "New product"}
              </h2>
              <button type="button" aria-label="Close" onClick={() => setEditing(null)} className="px-2 font-body text-lg text-oj-forest hover:text-oj-gold">
                ×
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-5">
              <div className="flex flex-col gap-5">
                <div className="grid grid-cols-3 gap-4">
                  <div className="col-span-2">
                    <AField label="Name">
                      <AInput value={editing.name ?? ""} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
                    </AField>
                  </div>
                  <AField label="Status">
                    <ASelect value={editing.status ?? "draft"} onChange={(e) => setEditing({ ...editing, status: e.target.value })}>
                      <option value="draft">Draft</option>
                      <option value="active">Active</option>
                      <option value="archived">Archived</option>
                    </ASelect>
                  </AField>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <AField label="Format">
                    <ASelect value={editing.format ?? "oil"} onChange={(e) => setEditing({ ...editing, format: e.target.value })}>
                      {FORMATS.map((f) => (
                        <option key={f} value={f}>{f}</option>
                      ))}
                    </ASelect>
                  </AField>
                  <AField label="Hair types">
                    <div className="flex flex-wrap gap-3 py-2">
                      {HAIR_TYPES.map((h) => (
                        <AToggle
                          key={h}
                          label={h}
                          checked={(editing.hairTypes ?? []).includes(h)}
                          onChange={(checked) =>
                            setEditing({
                              ...editing,
                              hairTypes: checked
                                ? [...(editing.hairTypes ?? []), h]
                                : (editing.hairTypes ?? []).filter((x: string) => x !== h),
                            })
                          }
                        />
                      ))}
                    </div>
                  </AField>
                </div>
                <AField label="Short description (cards + PDP intro)">
                  <ATextArea rows={2} value={editing.shortDescription ?? ""} onChange={(e) => setEditing({ ...editing, shortDescription: e.target.value })} />
                </AField>
                <AField label="The formula (PDP story)">
                  <RichText value={editing.description ?? ""} onChange={(description) => setEditing({ ...editing, description })} />
                </AField>
                <AField label="Benefits (one per tag)">
                  <TagInput values={editing.benefits ?? []} onChange={(benefits) => setEditing({ ...editing, benefits })} />
                </AField>
                <AField label="How to use">
                  <ATextArea rows={3} value={editing.howToUse ?? ""} onChange={(e) => setEditing({ ...editing, howToUse: e.target.value })} />
                </AField>
                <AField label="Full INCI ingredients list">
                  <ATextArea rows={3} value={editing.fullIngredientsList ?? ""} onChange={(e) => setEditing({ ...editing, fullIngredientsList: e.target.value })} />
                </AField>
                <VariantsEditor variants={editing.variants ?? []} onChange={(variants) => setEditing({ ...editing, variants })} />
                <div>
                  <span className="mb-2 block font-body text-[10px] font-700 uppercase tracking-[0.18em] text-oj-forest">
                    Photography
                  </span>
                  <ImagesEditor images={editing.images ?? []} onChange={(images) => setEditing({ ...editing, images })} />
                </div>
                <ProductPicker
                  label="Related products"
                  selected={(editing.relatedProducts ?? []).map(String)}
                  onChange={(relatedProducts) => setEditing({ ...editing, relatedProducts })}
                />
                <SeoFields seo={editing.seo} onChange={(seo) => setEditing({ ...editing, seo })} />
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
