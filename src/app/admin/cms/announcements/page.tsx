"use client";

import { ResourceManager } from "@/components/admin/ResourceManager";
import { AField, AInput, AToggle, StatusChip } from "@/components/admin/kit";

export default function AnnouncementsAdminPage() {
  return (
    <ResourceManager
      resource="announcements"
      title="Announcement bar"
      singular="Announcement"
      intro="Rotating messages at the very top of every storefront page."
      columns={[
        { key: "message", label: "Message" },
        { key: "order", label: "Order" },
        {
          key: "active",
          label: "Status",
          render: (d) => <StatusChip value={d.active ? "active" : "inactive"} />,
        },
      ]}
      emptyDoc={() => ({ message: "", href: "", order: 0, active: true })}
      renderForm={(doc, set) => (
        <>
          <AField label="Message">
            <AInput value={doc.message ?? ""} onChange={(e) => set({ message: e.target.value })} />
          </AField>
          <AField label="Link (optional)" hint="Where clicking the message goes, e.g. /shop">
            <AInput value={doc.href ?? ""} onChange={(e) => set({ href: e.target.value })} />
          </AField>
          <AField label="Order" hint="Lower numbers rotate first">
            <AInput
              type="number"
              value={doc.order ?? 0}
              onChange={(e) => set({ order: Number(e.target.value) })}
            />
          </AField>
          <AToggle label="Active" checked={Boolean(doc.active)} onChange={(v) => set({ active: v })} />
        </>
      )}
      toPayload={(doc) => ({
        message: doc.message,
        href: doc.href || null,
        order: doc.order ?? 0,
        active: Boolean(doc.active),
      })}
    />
  );
}
