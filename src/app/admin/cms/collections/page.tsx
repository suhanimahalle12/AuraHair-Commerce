"use client";

import { ResourceManager } from "@/components/admin/ResourceManager";
import { AField, AInput, ASelect, ATextArea, AToggle, StatusChip } from "@/components/admin/kit";
import { ProductPicker } from "@/components/admin/ProductPicker";
import { SeoFields } from "@/components/admin/SeoFields";

export default function CollectionsAdminPage() {
  return (
    <ResourceManager
      resource="collections"
      title="Collections"
      singular="Collection"
      intro="Curated landing pages — create as many as the season asks for."
      columns={[
        { key: "title", label: "Title" },
        { key: "slug", label: "Slug" },
        { key: "products", label: "Products", render: (d) => String(d.products?.length ?? 0) },
        { key: "status", label: "Status", render: (d) => <StatusChip value={d.status} /> },
      ]}
      emptyDoc={() => ({ title: "", description: "", products: [], featured: false, order: 0, status: "draft", seo: {} })}
      renderForm={(doc, set) => (
        <>
          <AField label="Title">
            <AInput value={doc.title ?? ""} onChange={(e) => set({ title: e.target.value })} />
          </AField>
          <AField label="Description">
            <ATextArea rows={3} value={doc.description ?? ""} onChange={(e) => set({ description: e.target.value })} />
          </AField>
          <ProductPicker
            selected={(doc.products ?? []).map(String)}
            onChange={(ids) => set({ products: ids })}
          />
          <div className="grid grid-cols-2 gap-4">
            <AField label="Status">
              <ASelect value={doc.status ?? "draft"} onChange={(e) => set({ status: e.target.value })}>
                <option value="draft">Draft</option>
                <option value="published">Published</option>
              </ASelect>
            </AField>
            <AField label="Order">
              <AInput type="number" value={doc.order ?? 0} onChange={(e) => set({ order: Number(e.target.value) })} />
            </AField>
          </div>
          <AToggle label="Eligible for homepage featured band" checked={Boolean(doc.featured)} onChange={(v) => set({ featured: v })} />
          <SeoFields seo={doc.seo} onChange={(seo) => set({ seo })} />
        </>
      )}
      toPayload={(doc) => ({
        title: doc.title,
        description: doc.description ?? "",
        products: (doc.products ?? []).map(String),
        featured: Boolean(doc.featured),
        order: doc.order ?? 0,
        status: doc.status ?? "draft",
        seo: doc.seo ?? {},
      })}
    />
  );
}
