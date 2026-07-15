import Link from "next/link";
import { requireAdmin } from "@/lib/auth/session";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { ToastProvider } from "@/components/ui/ToastProvider";

export const dynamic = "force-dynamic";

/**
 * Admin shell — server-side role enforcement on every admin page
 * (middleware is the first gate; this is the authoritative one).
 */

const NAV_GROUPS: { label: string; items: { href: string; label: string }[] }[] = [
  {
    label: "Store",
    items: [
      { href: "/admin", label: "Dashboard" },
      { href: "/admin/orders", label: "Orders" },
      { href: "/admin/products", label: "Products" },
      { href: "/admin/inventory", label: "Inventory" },
      { href: "/admin/customers", label: "Customers" },
      { href: "/admin/coupons", label: "Coupons" },
      { href: "/admin/reviews", label: "Reviews & Q&A" },
      { href: "/admin/analytics", label: "Analytics" },
    ],
  },
  {
    label: "Content",
    items: [
      { href: "/admin/cms/homepage", label: "Homepage" },
      { href: "/admin/cms/announcements", label: "Announcements" },
      { href: "/admin/cms/collections", label: "Collections" },
      { href: "/admin/cms/concerns", label: "Concerns" },
      { href: "/admin/cms/ingredients", label: "Ingredients" },
      { href: "/admin/cms/journal", label: "Journal" },
      { href: "/admin/cms/faqs", label: "FAQs" },
      { href: "/admin/cms/policies", label: "Policies" },
    ],
  },
  {
    label: "System",
    items: [
      { href: "/admin/settings", label: "Settings" },
      // SEO / AEO / GEO Control Center joins here in Phase 6.
    ],
  },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin("/admin");

  return (
    <ToastProvider>
      <div className="flex min-h-screen bg-oj-cream">
        <aside className="hidden w-60 shrink-0 flex-col border-r border-oj-forest/15 bg-oj-forest-deep px-6 py-8 md:flex">
          <Link href="/admin" className="font-display text-2xl font-500 uppercase tracking-[0.34em] text-oj-sand">
            Ojas
          </Link>
          <p className="mt-1 font-body text-[10px] font-500 uppercase tracking-[0.22em] text-oj-gold-light">
            Atelier admin
          </p>
          <nav className="mt-8 flex flex-1 flex-col gap-6 overflow-y-auto">
            {NAV_GROUPS.map((group) => (
              <div key={group.label}>
                <p className="mb-2.5 font-body text-[9px] font-700 uppercase tracking-[0.28em] text-oj-sand/40">
                  {group.label}
                </p>
                <div className="flex flex-col gap-2">
                  {group.items.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="font-body text-[12px] font-500 tracking-[0.06em] text-oj-sand/80 transition-colors hover:text-oj-gold-light"
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </nav>
          <Link href="/" className="mt-6 font-body text-[10px] font-600 uppercase tracking-[0.18em] text-oj-sand/50 transition-colors hover:text-oj-gold-light">
            ← View storefront
          </Link>
        </aside>
        <div className="min-w-0 flex-1">
          <header className="flex items-center justify-between border-b border-oj-forest/15 bg-white/40 px-8 py-4">
            <p className="font-body text-xs text-oj-ink/70">
              Signed in as <span className="font-600 text-oj-forest">{user.email}</span>{" "}
              <span className="uppercase tracking-[0.18em] text-oj-gold">({user.role})</span>
            </p>
            <SignOutButton />
          </header>
          <main className="p-8">{children}</main>
        </div>
      </div>
    </ToastProvider>
  );
}
