"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { signOut } from "next-auth/react";

/**
 * Admin chrome per the reference UI (OJAS Admin.dc.html): 248px sidebar with
 * grouped nav (icons, gold count badges, forest active state) and a profile
 * footer; 64px topbar with the page title, global search, light/dark theme
 * toggle and a notification bell. All colours come from the `.admin-theme`
 * CSS variables so the toggle restyles the whole panel.
 *
 * UI only — routes, auth and data flows are unchanged; badge counts and the
 * bell come from live DB counts passed in by the (server) admin layout.
 */

export interface AdminBadges {
  /** Orders awaiting fulfilment (paid/processing). */
  orders: number;
  /** Pending reviews + unanswered questions. */
  reviews: number;
  /** Unread contact-form submissions. */
  contact: number;
}

interface NavChild {
  /** Full path (+ query or #hash) this child deep-links to. */
  href: string;
  label: string;
  /** True when this child is the page's own default view — active whenever
   *  the parent path is visited with no distinguishing query/hash. */
  isDefault?: boolean;
}

interface NavItem {
  href: string;
  label: string;
  icon: string;
  badge?: number;
  /** Real sub-views of a single page (tabs/anchors), never fabricated routes. */
  children?: NavChild[];
}

const THEME_KEY = "ojas-admin-theme";

function navGroups(badges: AdminBadges): { label: string; items: NavItem[] }[] {
  return [
    {
      label: "Overview",
      items: [
        { href: "/admin", label: "Dashboard", icon: "◈" },
        {
          href: "/admin/analytics",
          label: "Analytics",
          icon: "∿",
          children: [
            { href: "/admin/analytics", label: "Overview", isDefault: true },
            { href: "/admin/analytics/revenue", label: "Revenue" },
            { href: "/admin/analytics/traffic", label: "Traffic" },
            { href: "/admin/analytics/sales", label: "Sales" },
            { href: "/admin/analytics/products", label: "Products" },
            { href: "/admin/analytics/customers", label: "Customers" },
            { href: "/admin/analytics/marketing", label: "Marketing" },
            { href: "/admin/analytics/funnel", label: "Conversion Funnel" },
          ],
        },
        { href: "/admin/reports", label: "Reports", icon: "▥" },
      ],
    },
    {
      label: "Catalog",
      items: [
        {
          href: "/admin/products",
          label: "Products",
          icon: "✦",
          children: [
            { href: "/admin/products", label: "All Products", isDefault: true },
            { href: "/admin/products/create", label: "Create Product" },
            { href: "/admin/products/categories", label: "Categories" },
            { href: "/admin/cms/collections", label: "Collections" },
            { href: "/admin/inventory", label: "Inventory" },
            { href: "/admin/products/variants", label: "Variants" },
            { href: "/admin/products/bulk-upload", label: "Bulk Upload" },
          ],
        },
        {
          href: "/admin/orders",
          label: "Orders",
          icon: "❒",
          badge: badges.orders,
          children: [
            { href: "/admin/orders", label: "All Orders", isDefault: true },
            { href: "/admin/orders/details", label: "Order Details" },
            { href: "/admin/orders/returns", label: "Returns" },
            { href: "/admin/orders/refunds", label: "Refunds" },
          ],
        },
        {
          href: "/admin/customers",
          label: "Customers",
          icon: "◉",
          children: [
            { href: "/admin/customers", label: "All Customers", isDefault: true },
            { href: "/admin/customers/detail", label: "Customer Detail" },
            { href: "/admin/customers/segments", label: "Segments" },
          ],
        },
        {
          href: "/admin/reviews",
          label: "Reviews",
          icon: "★",
          badge: badges.reviews,
          children: [
            { href: "/admin/reviews?tab=reviews", label: "Reviews", isDefault: true },
            { href: "/admin/reviews?tab=qa", label: "Questions" },
          ],
        },
      ],
    },
    {
      label: "Growth",
      items: [
        {
          href: "/admin/marketing",
          label: "Marketing",
          icon: "◆",
          children: [
            { href: "/admin/marketing", label: "Overview", isDefault: true },
            { href: "/admin/coupons", label: "Coupons" },
            { href: "/admin/marketing/gift-cards", label: "Gift Cards" },
            { href: "/admin/marketing/email-campaigns", label: "Email Campaigns" },
            { href: "/admin/marketing/push-notifications", label: "Push Notifications" },
          ],
        },
      ],
    },
    {
      label: "Content",
      items: [
        {
          href: "/admin/cms/overview",
          label: "Content / CMS",
          icon: "▤",
          children: [
            { href: "/admin/cms/overview", label: "Overview", isDefault: true },
            { href: "/admin/support-pages", label: "Support Pages" },
            { href: "/admin/cms/create-blog", label: "Create Blog" },
            { href: "/admin/cms/hero", label: "Hero Banner" },
            { href: "/admin/cms/testimonials", label: "Testimonials" },
            { href: "/admin/cms/faqs", label: "FAQs" },
            { href: "/admin/cms/seo", label: "SEO Manager" },
            { href: "/admin/cms/redirects", label: "Redirects" },
          ],
        },
      ],
    },
    {
      label: "System",
      items: [
        { href: "/admin/media", label: "Media Library", icon: "▣" },
        {
          href: "/admin/settings",
          label: "Settings",
          icon: "✻",
          children: [
            { href: "/admin/settings/general", label: "General", isDefault: true },
            { href: "/admin/settings/brand", label: "Brand" },
            { href: "/admin/settings/navigation", label: "Navigation" },
            { href: "/admin/settings/payments", label: "Payments" },
            { href: "/admin/settings/shipping", label: "Shipping" },
            { href: "/admin/settings/taxes", label: "Taxes" },
            { href: "/admin/settings/notifications", label: "Notifications" },
            { href: "/admin/settings/roles", label: "Roles & Permissions" },
            { href: "/admin/settings/security", label: "Security & API" },
            { href: "/admin/settings/backup", label: "Backup & Restore" },
          ],
        },
        {
          href: "/admin/settings/roles",
          label: "Users & Access",
          icon: "◎",
          children: [
            { href: "/admin/settings/roles", label: "Admin Users", isDefault: true },
            { href: "/admin/audit-logs?tab=activity", label: "Activity Logs" },
            { href: "/admin/audit-logs?tab=audit", label: "Audit Logs" },
          ],
        },
        {
          href: "/admin/support-tickets",
          label: "Support",
          icon: "☏",
          badge: badges.contact,
          children: [
            { href: "/admin/support-tickets", label: "Support Tickets", isDefault: true },
            { href: "/admin/support-pages", label: "Support Pages CMS" },
            { href: "/admin/contact", label: "Contact Submissions" },
            { href: "/admin/newsletter", label: "Newsletter Subscribers" },
            { href: "/admin/notifications", label: "System Notifications" },
          ],
        },
        { href: "/admin/profile", label: "Profile", icon: "◐" },
      ],
    },
  ];
}

const PAGE_TITLES: [string, string][] = [
  ["/admin/support-pages", "Support Pages CMS"],
  ["/admin/orders/details", "Order Details"],
  ["/admin/orders/returns", "Returns (RMA) Management"],
  ["/admin/orders/refunds", "Refund Management"],
  ["/admin/orders", "Orders"],
  ["/admin/products/categories", "Product Categories"],
  ["/admin/products/create", "Create Product"],
  ["/admin/products/variants", "Product Variants"],
  ["/admin/products/bulk-upload", "Bulk Upload"],
  ["/admin/products", "Products"],
  ["/admin/inventory", "Inventory"],
  ["/admin/customers/detail", "Customer Detail"],
  ["/admin/customers/segments", "Customer Segments"],
  ["/admin/customers", "Customers"],
  ["/admin/coupons", "Coupons"],
  ["/admin/reviews", "Reviews & Q&A"],
  ["/admin/contact", "Contact Submissions"],
  ["/admin/analytics/revenue", "Analytics — Revenue"],
  ["/admin/analytics/traffic", "Analytics — Traffic"],
  ["/admin/analytics/sales", "Analytics — Sales"],
  ["/admin/analytics/products", "Analytics — Products"],
  ["/admin/analytics/customers", "Analytics — Customers"],
  ["/admin/analytics/marketing", "Analytics — Marketing"],
  ["/admin/analytics/funnel", "Analytics — Conversion Funnel"],
  ["/admin/analytics", "Analytics"],
  ["/admin/cms/overview", "CMS Overview"],
  ["/admin/cms/create-blog", "Create Blog"],
  ["/admin/cms/hero", "Hero Banner Manager"],
  ["/admin/cms/testimonials", "Testimonials"],
  ["/admin/cms/faqs", "FAQs"],
  ["/admin/cms/seo", "SEO Manager"],
  ["/admin/cms/redirects", "Redirect Management"],
  ["/admin/cms/homepage", "Homepage"],
  ["/admin/cms/announcements", "Announcements"],
  ["/admin/cms/collections", "Collections"],
  ["/admin/cms/concerns", "Concerns"],
  ["/admin/cms/ingredients", "Ingredients"],
  ["/admin/cms/journal", "Journal"],
  ["/admin/cms/faqs", "FAQs"],
  ["/admin/cms/policies", "Policies"],
  ["/admin/reports", "Reports"],
  ["/admin/marketing/gift-cards", "Gift Cards"],
  ["/admin/marketing/email-campaigns", "Email Campaigns"],
  ["/admin/marketing/push-notifications", "Push Notifications"],
  ["/admin/marketing", "Marketing"],
  ["/admin/media", "Media Library"],
  ["/admin/support-tickets", "Support Tickets"],
  ["/admin/newsletter", "Newsletter Subscribers"],
  ["/admin/notifications", "System Notifications"],
  ["/admin/audit-logs", "Activity & Audit Logs"],
  ["/admin/seo", "SEO Manager"],
  ["/admin/settings/general", "General Settings"],
  ["/admin/settings/brand", "Brand Settings"],
  ["/admin/settings/navigation", "Navigation Settings"],
  ["/admin/settings/payments", "Payment Settings"],
  ["/admin/settings/shipping", "Shipping Settings"],
  ["/admin/settings/taxes", "Tax Settings"],
  ["/admin/settings/notifications", "Notification Settings"],
  ["/admin/settings/roles", "Roles & Permissions"],
  ["/admin/settings/security", "Security & API"],
  ["/admin/settings/backup", "Backup & Restore"],
  ["/admin/settings", "Settings"],
  ["/admin/profile", "Profile"],
];

function pageTitleFor(pathname: string): string {
  const hit = PAGE_TITLES.find(([prefix]) => pathname.startsWith(prefix));
  return hit ? hit[1] : "Dashboard";
}

export function AdminShell({
  user,
  badges,
  children,
}: {
  user: { name?: string | null; email?: string | null; role: string };
  badges: AdminBadges;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dark, setDark] = useState(false);
  const [search, setSearch] = useState("");
  // Disclosure state for dropdown groups (Analytics/Reviews/Settings) — every
  // group starts collapsed, same as the reference; the currently active
  // group auto-opens once on load so a deep link doesn't land hidden.
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [hash, setHash] = useState("");

  useEffect(() => setSidebarOpen(false), [pathname]);

  // Hash-based children (Analytics' anchors) can only be resolved client-side
  // and only matter once their group is open, so tracking this post-mount
  // never risks an SSR/hydration mismatch.
  useEffect(() => {
    const sync = () => setHash(window.location.hash);
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, [pathname]);

  useEffect(() => {
    try {
      setDark(localStorage.getItem(THEME_KEY) === "dark");
    } catch {}
  }, []);

  function toggleTheme() {
    setDark((d) => {
      try {
        localStorage.setItem(THEME_KEY, d ? "light" : "dark");
      } catch {}
      return !d;
    });
  }

  function onSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = search.trim();
    if (q) router.push(`/admin/products?q=${encodeURIComponent(q)}`);
  }

  const isActive = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);

  /** Does this dropdown child (a real tab/anchor, never a fabricated route)
   *  represent the current view? */
  function isChildActive(child: NavChild): boolean {
    const hashIdx = child.href.indexOf("#");
    const queryIdx = child.href.indexOf("?");
    const splitIdx = hashIdx >= 0 ? hashIdx : queryIdx >= 0 ? queryIdx : -1;
    const path = splitIdx >= 0 ? child.href.slice(0, splitIdx) : child.href;
    if (pathname !== path) return false;
    const rest = splitIdx >= 0 ? child.href.slice(splitIdx) : "";
    if (rest === "") return hash === "";
    if (rest.startsWith("#")) return hash === rest;
    const params = new URLSearchParams(rest.slice(1));
    for (const [key, value] of params) {
      const actual = searchParams.get(key);
      if (actual !== value) {
        // A default child still counts as active while the param is absent
        // entirely (matches the page's own internal default-tab fallback).
        if (child.isDefault && actual === null) continue;
        return false;
      }
    }
    return true;
  }

  const groups = navGroups(badges);

  // Auto-open whichever dropdown contains the current view once, so a direct
  // link (e.g. a bookmark to Settings → Shipping & tax) doesn't land hidden;
  // never fights a manual collapse afterwards.
  useEffect(() => {
    setExpanded((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const group of groups) {
        for (const item of group.items) {
          if (item.children?.some(isChildActive) && next[item.label] === undefined) {
            next[item.label] = true;
            changed = true;
          }
        }
      }
      return changed ? next : prev;
    });
    // Re-evaluate whenever the route or hash changes; `groups`/`isChildActive`
    // are rebuilt every render from the same badges/pathname/searchParams/hash
    // inputs already listed, so including them would just churn the effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, searchParams, hash]);

  return (
    <div className="admin-theme flex min-h-screen" data-theme={dark ? "dark" : "light"}>
      {/* ── Sidebar ─────────────────────────────────────────────────────── */}
      <aside
        className={`fixed inset-y-0 z-[70] flex h-screen w-[248px] shrink-0 flex-col border-r border-[var(--a-line)] bg-[var(--a-side)] transition-[left] duration-300 ${
          sidebarOpen ? "left-0" : "-left-[260px]"
        } lg:sticky lg:top-0 lg:left-0`}
      >
        <div className="border-b border-[var(--a-line)] px-6 pb-5 pt-6">
          <Link
            href="/admin"
            className="block pl-[0.28em] font-display text-[26px] font-600 uppercase leading-none tracking-[0.28em] text-[var(--a-gold)]"
          >
            Ojas
          </Link>
          <p className="mt-1 pl-[0.32em] font-body text-[8px] font-500 uppercase tracking-[0.32em] text-[var(--a-dim)]">
            Atelier · Admin
          </p>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4">
          {groups.map((group) => (
            <div key={group.label} className="mb-4.5">
              <p className="px-3 pb-2 font-body text-[9px] font-600 uppercase tracking-[0.16em] text-[var(--a-dim)]">
                {group.label}
              </p>
              {group.items.map((item) => {
                if (!item.children) {
                  const active = isActive(item.href);
                  return (
                    <Link
                      key={item.label}
                      href={item.href}
                      className="mb-0.5 flex items-center gap-3 rounded-lg px-3 py-2.5 font-body text-[13.5px] font-500 transition-colors duration-200 hover:bg-[var(--a-hover)]"
                      style={{
                        background: active ? "var(--a-active-bg)" : undefined,
                        color: active ? "var(--a-active-fg)" : "var(--a-text)",
                      }}
                    >
                      <span className="w-[18px] text-center text-sm leading-none" aria-hidden="true">
                        {item.icon}
                      </span>
                      <span className="flex-1">{item.label}</span>
                      {item.badge ? (
                        <span className="rounded-full bg-[var(--a-gold)] px-[7px] py-0.5 font-body text-[10px] font-700 text-oj-forest-deep">
                          {item.badge}
                        </span>
                      ) : null}
                    </Link>
                  );
                }

                // Disclosure group: real sub-views of one page (tabs/anchors).
                // The parent row only toggles — matches the reference, where
                // clicking a group with children never navigates by itself.
                const open = Boolean(expanded[item.label]);
                const kidActive = item.children.some(isChildActive);
                return (
                  <div key={item.label}>
                    <button
                      type="button"
                      onClick={() => setExpanded((prev) => ({ ...prev, [item.label]: !open }))}
                      aria-expanded={open}
                      className="mb-0.5 flex w-full items-center gap-3 rounded-lg px-3 py-2.5 font-body text-[13.5px] font-500 transition-colors duration-200 hover:bg-[var(--a-hover)]"
                      style={{
                        background: kidActive && !open ? "var(--a-active-bg)" : undefined,
                        color: kidActive ? "var(--a-active-fg)" : "var(--a-text)",
                      }}
                    >
                      <span className="w-[18px] text-center text-sm leading-none" aria-hidden="true">
                        {item.icon}
                      </span>
                      <span className="flex-1 text-left">{item.label}</span>
                      {item.badge ? (
                        <span className="rounded-full bg-[var(--a-gold)] px-[7px] py-0.5 font-body text-[10px] font-700 text-oj-forest-deep">
                          {item.badge}
                        </span>
                      ) : null}
                      <span className="text-[10px] text-[var(--a-dim)]" aria-hidden="true">
                        {open ? "▾" : "▸"}
                      </span>
                    </button>
                    {open ? (
                      <div className="mb-0.5 flex flex-col">
                        {item.children.map((child) => {
                          const childActive = isChildActive(child);
                          return (
                            <Link
                              key={child.label}
                              href={child.href}
                              className="rounded-lg py-[7px] pl-[44px] pr-3 font-body text-[12.5px] transition-colors duration-200 hover:bg-[var(--a-hover)]"
                              style={{ color: childActive ? "var(--a-gold)" : "var(--a-dim)" }}
                            >
                              {child.label}
                            </Link>
                          );
                        })}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Profile footer */}
        <div className="flex items-center gap-3 border-t border-[var(--a-line)] p-3.5">
          <div
            aria-hidden="true"
            className="h-9 w-9 shrink-0 rounded-full"
            style={{ background: "linear-gradient(150deg,#2E4034,#C6A667)" }}
          />
          <div className="min-w-0 flex-1">
            <p className="truncate font-body text-[13px] font-600 text-[var(--a-text)]">
              {user.name || user.email}
            </p>
            <p className="font-body text-[11px] capitalize text-[var(--a-dim)]">{user.role}</p>
          </div>
          <button
            type="button"
            onClick={() => signOut({ callbackUrl: "/" })}
            title="Sign out"
            className="p-1 font-body text-[10px] font-600 uppercase tracking-[0.08em] text-[var(--a-dim)] transition-colors hover:text-[var(--a-gold)]"
          >
            Sign out
          </button>
        </div>
      </aside>

      {/* Mobile scrim */}
      {sidebarOpen ? (
        <button
          type="button"
          aria-label="Close menu"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-[65] bg-black/30 lg:hidden"
        />
      ) : null}

      {/* ── Main column ─────────────────────────────────────────────────── */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-[60] flex h-16 shrink-0 items-center gap-[18px] border-b border-[var(--a-line)] bg-[var(--a-card)] px-[clamp(16px,3vw,32px)] transition-colors duration-300">
          <button
            type="button"
            aria-label="Open menu"
            onClick={() => setSidebarOpen(true)}
            className="text-xl text-[var(--a-text)] lg:hidden"
          >
            ☰
          </button>
          <h1 className="font-display text-[26px] font-500 text-[var(--a-text)]">
            {pageTitleFor(pathname)}
          </h1>

          <form
            onSubmit={onSearch}
            className="ml-auto hidden max-w-[380px] flex-1 items-center gap-2.5 rounded-lg border border-[var(--a-line)] bg-[var(--a-bg)] px-3.5 py-2 sm:flex"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--a-dim)" strokeWidth="1.5" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products, name, SKU…"
              aria-label="Search products"
              className="w-full border-none bg-transparent font-body text-[13px] text-[var(--a-text)] outline-none placeholder:text-[var(--a-dim)]"
            />
          </form>

          <button
            type="button"
            onClick={toggleTheme}
            title="Toggle theme"
            aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
            className="ml-auto flex h-[38px] w-[38px] items-center justify-center rounded-lg border border-[var(--a-line)] text-[15px] text-[var(--a-text)] transition-colors hover:border-[var(--a-gold)] sm:ml-0"
          >
            {dark ? "☾" : "☀"}
          </button>

          <Link
            href="/admin/contact"
            title="Contact inbox"
            aria-label={`Notifications — ${badges.contact} unread contact message${badges.contact === 1 ? "" : "s"}`}
            className="relative flex h-[38px] w-[38px] items-center justify-center rounded-lg border border-[var(--a-line)] text-[var(--a-text)] transition-colors hover:border-[var(--a-gold)]"
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8" />
              <path d="M10 21a2 2 0 0 0 4 0" />
            </svg>
            {badges.contact > 0 ? (
              <span className="absolute right-[7px] top-[6px] h-[7px] w-[7px] rounded-full bg-[var(--a-accent)]" />
            ) : null}
          </Link>
        </header>

        <main className="flex-1 overflow-x-hidden p-[clamp(16px,3vw,32px)]">{children}</main>
      </div>
    </div>
  );
}
