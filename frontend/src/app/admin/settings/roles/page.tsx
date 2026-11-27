"use client";

import { useCallback, useEffect, useState } from "react";
import { AButton, AField, AInput, StatusChip, useAdminApi } from "@/components/admin/kit";
import { useToast } from "@/components/ui/ToastProvider";

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- user document
type Doc = Record<string, any>;

export default function RolesSettingsPage() {
  const api = useAdminApi();
  const { toast } = useToast();
  const [items, setItems] = useState<Doc[]>([]);
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "admin" });
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const data = await api<{ items: Doc[] }>("/api/admin/users");
    if (data) setItems(data.items);
    setLoading(false);
  }, [api]);

  useEffect(() => {
    void load();
  }, [load]);

  const section = "border border-oj-forest/15 bg-white/40 p-6 flex flex-col gap-4";
  const h2 = "font-display text-xl font-500 text-oj-forest";

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-3xl font-500 text-oj-forest">Roles &amp; Permissions</h1>
        <p className="mt-1 font-body text-sm font-300 text-oj-ink/70">
          Manage team access levels, administrative roles, and user permissions.
        </p>
      </div>

      <section className={section} aria-label="Role Access Matrix">
        <h2 className={h2}>Role Access Matrix</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left font-body text-sm">
            <thead>
              <tr className="border-b border-oj-forest/15">
                <th className="px-3 py-2 text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">Role</th>
                <th className="px-3 py-2 text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">Products &amp; Inventory</th>
                <th className="px-3 py-2 text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">Orders &amp; Customers</th>
                <th className="px-3 py-2 text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">Analytics &amp; Reports</th>
                <th className="px-3 py-2 text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">Store Settings &amp; API</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-oj-forest/10">
              <tr>
                <td className="px-3 py-2.5 font-600 text-oj-forest">Owner</td>
                <td className="px-3 py-2.5 text-oj-forest">Full Access</td>
                <td className="px-3 py-2.5 text-oj-forest">Full Access</td>
                <td className="px-3 py-2.5 text-oj-forest">Full Access</td>
                <td className="px-3 py-2.5 text-oj-forest">Full Access (Write)</td>
              </tr>
              <tr>
                <td className="px-3 py-2.5 font-600 text-oj-forest">Manager</td>
                <td className="px-3 py-2.5 text-oj-forest">Full Access</td>
                <td className="px-3 py-2.5 text-oj-forest">Full Access</td>
                <td className="px-3 py-2.5 text-oj-forest">Full Access</td>
                <td className="px-3 py-2.5 text-oj-ink/60">Read Only</td>
              </tr>
              <tr>
                <td className="px-3 py-2.5 font-600 text-oj-forest">Support</td>
                <td className="px-3 py-2.5 text-oj-ink/60">Read Only</td>
                <td className="px-3 py-2.5 text-oj-forest">Order Fulfillment &amp; Support</td>
                <td className="px-3 py-2.5 text-oj-ink/60">No Access</td>
                <td className="px-3 py-2.5 text-oj-ink/60">No Access</td>
              </tr>
              <tr>
                <td className="px-3 py-2.5 font-600 text-oj-forest">Admin</td>
                <td className="px-3 py-2.5 text-oj-forest">Full Access</td>
                <td className="px-3 py-2.5 text-oj-forest">Full Access</td>
                <td className="px-3 py-2.5 text-oj-forest">Full Access</td>
                <td className="px-3 py-2.5 text-oj-ink/60">Read Only</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className={section} aria-label="Admin users">
        <h2 className={h2}>Admin Users</h2>
        {loading ? (
          <p className="font-body text-sm text-oj-ink/75" aria-busy="true">Loading users…</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-oj-forest/15">
                  {["Name", "Email", "Role", "Status", ""].map((h, i) => (
                    <th key={i} className="px-3 py-2 font-body text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {items.map((u) => (
                  <tr key={u._id} className="border-b border-oj-forest/10 last:border-0">
                    <td className="px-3 py-2.5 font-body text-sm font-600 text-oj-forest">{u.name}</td>
                    <td className="px-3 py-2.5 font-body text-sm text-oj-ink/80">{u.email}</td>
                    <td className="px-3 py-2.5">
                      <span className="font-body text-sm capitalize text-oj-forest">{u.role}</span>
                    </td>
                    <td className="px-3 py-2.5"><StatusChip value={u.active === false ? "inactive" : "active"} /></td>
                    <td className="px-3 py-2.5 text-right">
                      <AButton
                        tone={u.active === false ? "ghost" : "danger"}
                        onClick={async () => {
                          const res = await api<{ item: Doc }>(`/api/admin/users/${u._id}`, {
                            method: "PATCH",
                            body: JSON.stringify({ active: u.active === false }),
                          });
                          if (res) {
                            toast(u.active === false ? "Reactivated admin account." : "Deactivated admin account.");
                            void load();
                          }
                        }}
                      >
                        {u.active === false ? "Reactivate" : "Deactivate"}
                      </AButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className={section} aria-label="Invite an admin">
        <h2 className={h2}>Invite / Create Admin User</h2>
        <div className="grid gap-4 sm:grid-cols-4">
          <AField label="Full Name">
            <AInput value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Jane Doe" />
          </AField>
          <AField label="Email Address">
            <AInput value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="jane@ojas.in" />
          </AField>
          <AField label="Temporary Password">
            <AInput type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </AField>
          <AField label="Assigned Role">
            <select
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              className="w-full rounded-md border border-oj-forest/20 bg-white/60 px-3 py-2 font-body text-sm text-oj-forest outline-none"
            >
              <option value="admin">Admin</option>
              <option value="manager">Manager</option>
              <option value="support">Support</option>
              <option value="owner">Owner</option>
            </select>
          </AField>
        </div>
        <div className="mt-2">
          <AButton
            onClick={async () => {
              if (!form.name || !form.email || !form.password) {
                toast("Please fill out all fields.", "error");
                return;
              }
              const res = await api<{ item: Doc }>("/api/admin/users", {
                method: "POST",
                body: JSON.stringify(form),
              });
              if (res) {
                toast("Admin user created.");
                setForm({ name: "", email: "", password: "", role: "admin" });
                void load();
              }
            }}
          >
            Create Admin Account
          </AButton>
        </div>
      </section>
    </div>
  );
}
