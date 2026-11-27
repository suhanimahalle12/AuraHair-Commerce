"use client";

import { useState } from "react";
import { AButton, AField, AInput, AToggle } from "@/components/admin/kit";
import { useToast } from "@/components/ui/ToastProvider";

interface NavItem {
  id: string;
  label: string;
  url: string;
  active: boolean;
  type: "header" | "footer";
}

const INITIAL_ITEMS: NavItem[] = [
  { id: "1", label: "Shop All", url: "/shop", active: true, type: "header" },
  { id: "2", label: "Hair Care Rituals", url: "/collections/rituals", active: true, type: "header" },
  { id: "3", label: "Concerns", url: "/concerns", active: true, type: "header" },
  { id: "4", label: "Ingredients", url: "/ingredients", active: true, type: "header" },
  { id: "5", label: "Ayurvedic Journal", url: "/journal", active: true, type: "header" },
  { id: "6", label: "About Us", url: "/about", active: true, type: "header" },
  { id: "7", label: "Shipping & Returns", url: "/policies/shipping", active: true, type: "footer" },
  { id: "8", label: "Privacy Policy", url: "/policies/privacy", active: true, type: "footer" },
  { id: "9", label: "Terms of Service", url: "/policies/terms", active: true, type: "footer" },
  { id: "10", label: "Contact Us", url: "/contact", active: true, type: "footer" },
];

export default function NavigationSettingsPage() {
  const { toast } = useToast();
  const [items, setItems] = useState<NavItem[]>(INITIAL_ITEMS);
  const [newItem, setNewItem] = useState({ label: "", url: "", type: "header" as "header" | "footer" });
  const [saving, setSaving] = useState(false);

  function toggleItem(id: string) {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, active: !item.active } : item)));
  }

  function deleteItem(id: string) {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }

  function addItem() {
    if (!newItem.label || !newItem.url) {
      toast("Please enter both a label and a URL path.", "error");
      return;
    }
    const created: NavItem = {
      id: Date.now().toString(),
      label: newItem.label,
      url: newItem.url,
      active: true,
      type: newItem.type,
    };
    setItems((prev) => [...prev, created]);
    setNewItem({ label: "", url: "", type: "header" });
    toast("Navigation item added.");
  }

  function saveNav() {
    setSaving(true);
    setTimeout(() => {
      setSaving(false);
      toast("Navigation settings saved successfully.");
    }, 400);
  }

  const section = "border border-oj-forest/15 bg-white/40 p-6 flex flex-col gap-4";
  const h2 = "font-display text-xl font-500 text-oj-forest";

  const headerItems = items.filter((i) => i.type === "header");
  const footerItems = items.filter((i) => i.type === "footer");

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-3xl font-500 text-oj-forest">Navigation Settings</h1>
        <p className="mt-1 font-body text-sm font-300 text-oj-ink/70">
          Configure primary storefront header navigation menus and footer quick links.
        </p>
      </div>

      <section className={section} aria-label="Header Menu Links">
        <h2 className={h2}>Header Navigation Menu</h2>
        <div className="flex flex-col divide-y divide-oj-forest/10">
          {headerItems.map((item) => (
            <div key={item.id} className="flex items-center justify-between py-3">
              <div>
                <p className="font-body text-sm font-600 text-oj-forest">{item.label}</p>
                <p className="font-body text-xs text-oj-ink/70">{item.url}</p>
              </div>
              <div className="flex items-center gap-4">
                <AToggle label="Active" checked={item.active} onChange={() => toggleItem(item.id)} />
                <AButton tone="danger" onClick={() => deleteItem(item.id)}>Remove</AButton>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className={section} aria-label="Footer Menu Links">
        <h2 className={h2}>Footer Navigation Links</h2>
        <div className="flex flex-col divide-y divide-oj-forest/10">
          {footerItems.map((item) => (
            <div key={item.id} className="flex items-center justify-between py-3">
              <div>
                <p className="font-body text-sm font-600 text-oj-forest">{item.label}</p>
                <p className="font-body text-xs text-oj-ink/70">{item.url}</p>
              </div>
              <div className="flex items-center gap-4">
                <AToggle label="Active" checked={item.active} onChange={() => toggleItem(item.id)} />
                <AButton tone="danger" onClick={() => deleteItem(item.id)}>Remove</AButton>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className={section} aria-label="Add New Nav Item">
        <h2 className={h2}>Add Navigation Item</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <AField label="Label">
            <AInput value={newItem.label} onChange={(e) => setNewItem({ ...newItem, label: e.target.value })} placeholder="e.g. Special Offer" />
          </AField>
          <AField label="URL Path">
            <AInput value={newItem.url} onChange={(e) => setNewItem({ ...newItem, url: e.target.value })} placeholder="e.g. /offers" />
          </AField>
          <AField label="Placement">
            <select
              value={newItem.type}
              onChange={(e) => setNewItem({ ...newItem, type: e.target.value as "header" | "footer" })}
              className="w-full rounded-md border border-oj-forest/20 bg-white/60 px-3 py-2 font-body text-sm text-oj-forest outline-none"
            >
              <option value="header">Header Menu</option>
              <option value="footer">Footer Menu</option>
            </select>
          </AField>
        </div>
        <div className="mt-2">
          <AButton onClick={addItem}>+ Add Link</AButton>
        </div>
      </section>

      <div>
        <AButton onClick={saveNav} disabled={saving}>
          {saving ? "Saving…" : "Save Navigation Settings"}
        </AButton>
      </div>
    </div>
  );
}
