import Link from "next/link";
import { requireAdmin } from "@/lib/auth/session";
import { SignOutButton } from "@/components/auth/SignOutButton";

export const dynamic = "force-dynamic";

/**
 * Admin shell — server-side role enforcement on every admin page
 * (middleware is the first gate; this is the authoritative one).
 * The full navigation fills in as modules land in Phase 5.
 */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin("/admin");

  return (
    <div className="flex min-h-screen bg-oj-cream">
      <aside className="hidden w-60 flex-col border-r border-oj-forest/15 bg-oj-forest-deep px-6 py-8 md:flex">
        <Link
          href="/admin"
          className="font-display text-2xl font-500 uppercase tracking-[0.34em] text-oj-sand"
        >
          Ojas
        </Link>
        <p className="mt-1 font-body text-[10px] font-500 uppercase tracking-[0.22em] text-oj-gold-light">
          Atelier admin
        </p>
        <nav className="mt-10 flex flex-col gap-4 font-body text-[12px] font-500 uppercase tracking-[0.18em] text-oj-sand/80">
          <Link href="/admin" className="transition-colors hover:text-oj-gold-light">
            Dashboard
          </Link>
          <Link href="/admin/orders" className="transition-colors hover:text-oj-gold-light">
            Orders
          </Link>
          {/* Products, Customers, CMS, SEO Control Center… — Phase 5/6 */}
        </nav>
      </aside>
      <div className="flex-1">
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
  );
}
