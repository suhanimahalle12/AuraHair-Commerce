"use client";

import { ResourceManager } from "@/components/admin/ResourceManager";
import { AField, AInput, ASelect, ATextArea, StatusChip } from "@/components/admin/kit";
import { ProductPicker } from "@/components/admin/ProductPicker";
import { RichText } from "@/components/admin/RichText";
import { SeoFields } from "@/components/admin/SeoFields";

export default function ConcernsAdminPage() {
  return (
    <ResourceManager
      resource="concerns"
      title="Hair concerns"
      singular="Concern"
      intro="Education-first landing pages: the reading, then the ritual."
      columns={[
        { key: "title", label: "Title" },
        { key: "slug", label: "Slug" },
        { key: "products", label: "Products", render: (d) => String(d.products?.length ?? 0) },
        { key: "status", label: "Status", render: (d) => <StatusChip value={d.status} /> },
      ]}
      emptyDoc={() => ({ title: "", intro: "", content: "", products: [], order: 0, status: "draft", seo: {} })}
      renderForm={(doc, set) => (
        <>
          <AField label="Title">
            <AInput value={doc.title ?? ""} onChange={(e) => set({ title: e.target.value })} />
          </AField>
          <AField label="Intro (one honest paragraph)">
            <ATextArea rows={2} value={doc.intro ?? ""} onChange={(e) => set({ intro: e.target.value })} />
          </AField>
          <AField label="Education content">
            <RichText value={doc.content ?? ""} onChange={(content) => set({ content })} />
          </AField>
          <ProductPicker
            label="The ritual (curated products, in order)"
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
          <SeoFields seo={doc.seo} onChange={(seo) => set({ seo })} />
        </>
      )}
      toPayload={(doc) => ({
        title: doc.title,
        intro: doc.intro ?? "",
        content: doc.content ?? "",
        products: (doc.products ?? []).map(String),
        order: doc.order ?? 0,
        status: doc.status ?? "draft",
        seo: doc.seo ?? {},
      })}
    />
  );
}
