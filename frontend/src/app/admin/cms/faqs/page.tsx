"use client";

import { ResourceManager } from "@/components/admin/ResourceManager";
import { AField, AInput, ASelect, ATextArea, StatusChip } from "@/components/admin/kit";

export default function FaqsAdminPage() {
  return (
    <ResourceManager
      resource="faqs"
      title="FAQ"
      singular="Question"
      intro="Searchable, categorized answers on the storefront FAQ page."
      columns={[
        { key: "question", label: "Question" },
        { key: "category", label: "Category" },
        { key: "order", label: "Order" },
        { key: "status", label: "Status", render: (d) => <StatusChip value={d.status} /> },
      ]}
      emptyDoc={() => ({ question: "", answer: "", category: "General", order: 0, status: "published" })}
      renderForm={(doc, set) => (
        <>
          <AField label="Question">
            <AInput value={doc.question ?? ""} onChange={(e) => set({ question: e.target.value })} />
          </AField>
          <AField label="Answer">
            <ATextArea rows={4} value={doc.answer ?? ""} onChange={(e) => set({ answer: e.target.value })} />
          </AField>
          <div className="grid grid-cols-3 gap-4">
            <AField label="Category">
              <AInput value={doc.category ?? ""} onChange={(e) => set({ category: e.target.value })} />
            </AField>
            <AField label="Order">
              <AInput type="number" value={doc.order ?? 0} onChange={(e) => set({ order: Number(e.target.value) })} />
            </AField>
            <AField label="Status">
              <ASelect value={doc.status ?? "published"} onChange={(e) => set({ status: e.target.value })}>
                <option value="draft">Draft</option>
                <option value="published">Published</option>
              </ASelect>
            </AField>
          </div>
        </>
      )}
      toPayload={(doc) => ({
        question: doc.question,
        answer: doc.answer,
        category: doc.category ?? "General",
        order: doc.order ?? 0,
        status: doc.status ?? "published",
      })}
    />
  );
}
