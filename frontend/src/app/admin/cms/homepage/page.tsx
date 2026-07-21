"use client";

import { ResourceManager } from "@/components/admin/ResourceManager";
import { AField, AInput, ATextArea, AToggle, StatusChip } from "@/components/admin/kit";

/**
 * Homepage bands (CLAUDE.md §4 CMS). Structured `config` blocks
 * (featured collection slug, why-us items, testimonial quotes) edit as JSON —
 * the band renderers validate defensively, so malformed config never breaks
 * the page, it just hides the band.
 */
export default function HomepageAdminPage() {
  return (
    <ResourceManager
      resource="homepage-sections"
      title="Homepage"
      singular="Section"
      intro="The bands of the home page, in order. Toggle, reorder and reword freely — changes go live immediately."
      creatable={false}
      deletable={false}
      searchable={false}
      columns={[
        { key: "order", label: "Order" },
        { key: "type", label: "Band" },
        { key: "title", label: "Title" },
        {
          key: "enabled",
          label: "Status",
          render: (d) => <StatusChip value={d.enabled ? "published" : "hidden"} />,
        },
      ]}
      emptyDoc={() => ({})}
      renderForm={(doc, set) => (
        <>
          <p className="font-body text-xs text-oj-ink/75">
            Band type: <span className="font-600 uppercase text-oj-forest">{doc.type}</span>
          </p>
          <AField label="Title">
            <AInput value={doc.title ?? ""} onChange={(e) => set({ title: e.target.value })} />
          </AField>
          <AField label="Subtitle">
            <ATextArea rows={2} value={doc.subtitle ?? ""} onChange={(e) => set({ subtitle: e.target.value })} />
          </AField>
          <AField label="Body (founder band)">
            <ATextArea rows={3} value={doc.body ?? ""} onChange={(e) => set({ body: e.target.value })} />
          </AField>
          <div className="grid grid-cols-2 gap-4">
            <AField label="Button label">
              <AInput
                value={doc.cta?.label ?? ""}
                onChange={(e) => set({ cta: { ...(doc.cta ?? {}), label: e.target.value } })}
              />
            </AField>
            <AField label="Button link">
              <AInput
                value={doc.cta?.href ?? ""}
                onChange={(e) => set({ cta: { ...(doc.cta ?? {}), href: e.target.value } })}
              />
            </AField>
          </div>
          <AField
            label="Structured content (JSON)"
            hint="Only for bands with lists — featured collection, why-us items, testimonials."
          >
            <ATextArea
              rows={6}
              value={
                typeof doc.__configText === "string"
                  ? doc.__configText
                  : doc.config
                    ? JSON.stringify(doc.config, null, 2)
                    : ""
              }
              onChange={(e) => set({ __configText: e.target.value })}
            />
          </AField>
          <AField label="Order">
            <AInput type="number" value={doc.order ?? 0} onChange={(e) => set({ order: Number(e.target.value) })} />
          </AField>
          <AToggle label="Show on homepage" checked={Boolean(doc.enabled)} onChange={(v) => set({ enabled: v })} />
        </>
      )}
      toPayload={(doc) => {
        let config = doc.config;
        if (typeof doc.__configText === "string") {
          try {
            config = doc.__configText.trim() ? JSON.parse(doc.__configText) : undefined;
          } catch {
            config = doc.config; // invalid JSON: keep the previous value
          }
        }
        return {
          title: doc.title ?? "",
          subtitle: doc.subtitle ?? "",
          body: doc.body ?? "",
          cta: doc.cta ?? {},
          config,
          order: doc.order ?? 0,
          enabled: Boolean(doc.enabled),
        };
      }}
    />
  );
}
