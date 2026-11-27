"use client";

import { ResourceManager } from "@/components/admin/ResourceManager";
import { AField, AInput, AToggle, StatusChip } from "@/components/admin/kit";

export default function TaxSettingsPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-3xl font-500 text-oj-forest">Tax Settings</h1>
        <p className="mt-1 font-body text-sm font-300 text-oj-ink/70">
          Manage store GST rules, tax percentages, and country-specific tax calculations.
        </p>
      </div>

      <ResourceManager
        resource="tax-rules"
        title="Tax Rules & Rates"
        singular="Tax Rule"
        searchable={false}
        columns={[
          { key: "name", label: "Rule Name" },
          { key: "rateBps", label: "Tax Rate", render: (d) => `${(d.rateBps ?? 0) / 100}%` },
          { key: "country", label: "Country", render: (d) => d.country ?? "IN" },
          { key: "active", label: "Status", render: (d) => <StatusChip value={d.active ? "active" : "inactive"} /> },
        ]}
        emptyDoc={() => ({ name: "", rateBps: 1800, country: "IN", priority: 1, active: true })}
        renderForm={(d, setForm) => (
          <>
            <AField label="Rule Name"><AInput value={d.name ?? ""} onChange={(e) => setForm({ name: e.target.value })} placeholder="GST 18%" /></AField>
            <AField label="Tax Rate (%)" hint="Prices are GST-inclusive; this drives invoice breakdown">
              <AInput
                type="number"
                value={(d.rateBps ?? 0) / 100}
                onChange={(e) => setForm({ rateBps: Math.round(Number(e.target.value) * 100) })}
              />
            </AField>
            <AField label="Country Code">
              <AInput value={d.country ?? "IN"} onChange={(e) => setForm({ country: e.target.value.toUpperCase() })} />
            </AField>
            <AToggle label="Active" checked={Boolean(d.active)} onChange={(v) => setForm({ active: v })} />
          </>
        )}
        toPayload={(d) => ({
          name: d.name,
          rateBps: d.rateBps ?? 0,
          country: d.country ?? "IN",
          priority: d.priority ?? 1,
          active: Boolean(d.active),
        })}
      />
    </div>
  );
}
