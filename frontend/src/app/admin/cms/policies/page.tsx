"use client";

import { ResourceManager } from "@/components/admin/ResourceManager";
import { AField, AInput } from "@/components/admin/kit";
import { RichText } from "@/components/admin/RichText";

export default function PoliciesAdminPage() {
  return (
    <ResourceManager
      resource="policies"
      title="Policy pages"
      singular="Policy"
      intro="Privacy, terms, refunds, returns and shipping — live rich text, no code."
      deletable={false}
      columns={[
        { key: "title", label: "Title" },
        { key: "slug", label: "URL", render: (d) => `/policies/${d.slug}` },
        {
          key: "updatedAt",
          label: "Last updated",
          render: (d) => new Date(d.updatedAt).toLocaleDateString("en-IN", { dateStyle: "medium" }),
        },
      ]}
      emptyDoc={() => ({ title: "", slug: "", content: "" })}
      renderForm={(doc, set) => (
        <>
          <div className="grid grid-cols-2 gap-4">
            <AField label="Title">
              <AInput value={doc.title ?? ""} onChange={(e) => set({ title: e.target.value })} />
            </AField>
            <AField label="Slug" hint="Changing this changes the page URL">
              <AInput value={doc.slug ?? ""} onChange={(e) => set({ slug: e.target.value })} />
            </AField>
          </div>
          <AField label="Policy text">
            <RichText value={doc.content ?? ""} onChange={(content) => set({ content })} minHeight={320} />
          </AField>
        </>
      )}
      toPayload={(doc) => ({ title: doc.title, slug: doc.slug, content: doc.content ?? "" })}
    />
  );
}
