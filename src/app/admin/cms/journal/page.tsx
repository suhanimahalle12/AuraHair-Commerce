"use client";

import { ResourceManager } from "@/components/admin/ResourceManager";
import { AField, AInput, ASelect, ATextArea, StatusChip, TagInput } from "@/components/admin/kit";
import { RichText } from "@/components/admin/RichText";
import { SeoFields } from "@/components/admin/SeoFields";

export default function JournalAdminPage() {
  return (
    <ResourceManager
      resource="posts"
      title="Journal"
      singular="Article"
      intro="Letters from the atelier. Deleting archives (soft delete) — history is never destroyed."
      columns={[
        { key: "title", label: "Title" },
        {
          key: "publishedAt",
          label: "Published",
          render: (d) =>
            d.publishedAt ? new Date(d.publishedAt).toLocaleDateString("en-IN", { dateStyle: "medium" }) : "—",
        },
        { key: "status", label: "Status", render: (d) => <StatusChip value={d.status} /> },
      ]}
      emptyDoc={() => ({
        title: "",
        excerpt: "",
        content: "",
        tags: [],
        author: { name: "Meera Iyer", bio: "" },
        status: "draft",
        publishedAt: null,
        seo: {},
      })}
      renderForm={(doc, set) => (
        <>
          <AField label="Title">
            <AInput value={doc.title ?? ""} onChange={(e) => set({ title: e.target.value })} />
          </AField>
          <AField label="Excerpt (shows on the journal list)">
            <ATextArea rows={2} value={doc.excerpt ?? ""} onChange={(e) => set({ excerpt: e.target.value })} />
          </AField>
          <AField label="Article">
            <RichText value={doc.content ?? ""} onChange={(content) => set({ content })} minHeight={320} />
          </AField>
          <div className="grid grid-cols-2 gap-4">
            <AField label="Author name">
              <AInput
                value={doc.author?.name ?? ""}
                onChange={(e) => set({ author: { ...(doc.author ?? {}), name: e.target.value } })}
              />
            </AField>
            <AField label="Author bio">
              <AInput
                value={doc.author?.bio ?? ""}
                onChange={(e) => set({ author: { ...(doc.author ?? {}), bio: e.target.value } })}
              />
            </AField>
          </div>
          <AField label="Tags">
            <TagInput values={doc.tags ?? []} onChange={(tags) => set({ tags })} />
          </AField>
          <div className="grid grid-cols-2 gap-4">
            <AField label="Status">
              <ASelect value={doc.status ?? "draft"} onChange={(e) => set({ status: e.target.value })}>
                <option value="draft">Draft</option>
                <option value="published">Published</option>
              </ASelect>
            </AField>
            <AField label="Publish date">
              <AInput
                type="date"
                value={doc.publishedAt ? String(doc.publishedAt).slice(0, 10) : ""}
                onChange={(e) => set({ publishedAt: e.target.value || null })}
              />
            </AField>
          </div>
          <SeoFields seo={doc.seo} onChange={(seo) => set({ seo })} />
        </>
      )}
      toPayload={(doc) => ({
        title: doc.title,
        excerpt: doc.excerpt ?? "",
        content: doc.content ?? "",
        tags: doc.tags ?? [],
        author: { name: doc.author?.name || "The OJAS Journal", bio: doc.author?.bio ?? "" },
        status: doc.status ?? "draft",
        publishedAt: doc.publishedAt || (doc.status === "published" ? new Date().toISOString() : null),
        seo: doc.seo ?? {},
      })}
    />
  );
}
