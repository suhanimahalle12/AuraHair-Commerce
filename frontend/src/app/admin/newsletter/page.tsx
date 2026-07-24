"use client";

import { AField, AInput, AToggle } from "@/components/admin/kit";
import { ResourceManager, type AdminDoc } from "@/components/admin/ResourceManager";

/** Footer/homepage newsletter signups (Support → Newsletter Subscribers). */
export default function NewsletterAdminPage() {
  return (
    <ResourceManager
      resource="newsletter-subscribers"
      title="Newsletter subscribers"
      singular="Subscriber"
      intro="Every email captured via the footer or homepage newsletter band."
      creatable={false}
      columns={[
        { key: "email", label: "Email" },
        { key: "source", label: "Source", render: (d) => d.source || "footer" },
        {
          key: "status",
          label: "Status",
          render: (d) => (d.unsubscribedAt ? "Unsubscribed" : "Active"),
        },
        {
          key: "createdAt",
          label: "Joined",
          render: (d) => new Date(d.createdAt).toLocaleDateString("en-IN", { dateStyle: "medium" }),
        },
      ]}
      emptyDoc={() => ({ email: "", source: "footer" })}
      toPayload={(doc: AdminDoc) => ({
        email: doc.email,
        source: doc.source,
        unsubscribedAt: doc.unsubscribedAt ?? null,
      })}
      renderForm={(doc, set) => (
        <>
          <AField label="Email">
            <AInput type="email" value={doc.email ?? ""} disabled />
          </AField>
          <AField label="Source">
            <AInput value={doc.source ?? ""} disabled />
          </AField>
          <AToggle
            label="Unsubscribed"
            checked={Boolean(doc.unsubscribedAt)}
            onChange={(checked) => set({ unsubscribedAt: checked ? new Date().toISOString() : null })}
          />
        </>
      )}
    />
  );
}
