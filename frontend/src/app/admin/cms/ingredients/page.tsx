"use client";

import { ResourceManager } from "@/components/admin/ResourceManager";
import { AField, AInput, ASelect, ATextArea, StatusChip, TagInput } from "@/components/admin/kit";
import { SeoFields } from "@/components/admin/SeoFields";

export default function IngredientsAdminPage() {
  return (
    <ResourceManager
      resource="ingredients"
      title="Ingredient library"
      singular="Ingredient"
      intro="Sourcing, benefits and science — one story page per herb."
      columns={[
        { key: "name", label: "Name" },
        { key: "botanicalName", label: "Botanical name" },
        { key: "status", label: "Status", render: (d) => <StatusChip value={d.status} /> },
      ]}
      emptyDoc={() => ({ name: "", botanicalName: "", story: "", benefits: [], scienceNotes: "", status: "draft", seo: {} })}
      renderForm={(doc, set) => (
        <>
          <div className="grid grid-cols-2 gap-4">
            <AField label="Name">
              <AInput value={doc.name ?? ""} onChange={(e) => set({ name: e.target.value })} />
            </AField>
            <AField label="Botanical name">
              <AInput value={doc.botanicalName ?? ""} onChange={(e) => set({ botanicalName: e.target.value })} />
            </AField>
          </div>
          <AField label="The sourcing story">
            <ATextArea rows={4} value={doc.story ?? ""} onChange={(e) => set({ story: e.target.value })} />
          </AField>
          <AField label="The science (honest, cited where possible)">
            <ATextArea rows={4} value={doc.scienceNotes ?? ""} onChange={(e) => set({ scienceNotes: e.target.value })} />
          </AField>
          <AField label="Benefits (one per tag)">
            <TagInput values={doc.benefits ?? []} onChange={(benefits) => set({ benefits })} />
          </AField>
          <AField label="Status">
            <ASelect value={doc.status ?? "draft"} onChange={(e) => set({ status: e.target.value })}>
              <option value="draft">Draft</option>
              <option value="published">Published</option>
            </ASelect>
          </AField>
          <SeoFields seo={doc.seo} onChange={(seo) => set({ seo })} />
        </>
      )}
      toPayload={(doc) => ({
        name: doc.name,
        botanicalName: doc.botanicalName ?? "",
        story: doc.story ?? "",
        scienceNotes: doc.scienceNotes ?? "",
        benefits: doc.benefits ?? [],
        status: doc.status ?? "draft",
        seo: doc.seo ?? {},
      })}
    />
  );
}
