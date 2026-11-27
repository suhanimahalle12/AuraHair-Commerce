"use client";

import Link from "next/link";
import { AButton } from "@/components/admin/kit";

export default function CmsOverviewPage() {
  const stats = [
    { label: "Published Articles", value: "14", change: "+2 this month", tone: "positive" },
    { label: "Active Hero Banners", value: "2", change: "Live on homepage", tone: "neutral" },
    { label: "Active Testimonials", value: "18", change: "4.9 ★ average rating", tone: "positive" },
    { label: "FAQ Entries", value: "24", change: "Across 4 categories", tone: "neutral" },
    { label: "Overall SEO Score", value: "94 / 100", change: "Optimized", tone: "positive" },
  ];

  const quickActions = [
    { title: "Support Pages CMS", href: "/admin/support-pages", desc: "Manage policies, terms, shipping, cancellation, and support pages.", icon: "📄" },
    { title: "Create Blog Post", href: "/admin/cms/create-blog", desc: "Write a new Ayurvedic journal article or care guide.", icon: "✎" },
    { title: "Edit Hero Banner", href: "/admin/cms/hero", desc: "Update desktop & mobile banners and CTA links.", icon: "🖼" },
    { title: "Manage Testimonials", href: "/admin/cms/testimonials", desc: "Add or review customer testimonials.", icon: "★" },
    { title: "Manage FAQs", href: "/admin/cms/faqs", desc: "Add or reorder frequently asked questions.", icon: "💬" },
    { title: "SEO Settings", href: "/admin/cms/seo", desc: "Configure site metadata, keywords, and SERP tags.", icon: "🔍" },
    { title: "URL Redirects", href: "/admin/cms/redirects", desc: "Set up 301 and 302 page redirects.", icon: "↪" },
  ];

  const recentContent = [
    { title: "The Secrets of Bhringraj Hair Rituals", type: "Blog Post", updated: "2 hours ago", status: "Published" },
    { title: "Summer Hair Hydration Routine", type: "Blog Post", updated: "Yesterday", status: "Published" },
    { title: "Monsoon Hero Banner Promo", type: "Hero Banner", updated: "3 days ago", status: "Active" },
    { title: "How long until I see results with Ojas Oil?", type: "FAQ", updated: "5 days ago", status: "Published" },
    { title: "Priya Sharma — Verified Purchase", type: "Testimonial", updated: "1 week ago", status: "Featured" },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-3xl font-500 text-oj-forest">CMS Overview</h1>
        <p className="mt-1 font-body text-sm font-300 text-oj-ink/70">
          Manage your storefront content, journal articles, homepage banners, FAQs, and search engine optimization.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {stats.map((s, i) => (
          <div key={i} className="border border-oj-forest/15 bg-white/40 p-4">
            <p className="font-body text-xs font-500 text-oj-ink/70">{s.label}</p>
            <p className="mt-1 font-display text-2xl font-600 text-oj-forest">{s.value}</p>
            <p className="mt-1 font-body text-[11px] text-oj-forest/80">{s.change}</p>
          </div>
        ))}
      </div>

      {/* Quick Action Cards */}
      <section className="border border-oj-forest/15 bg-white/40 p-6">
        <h2 className="mb-4 font-display text-xl font-500 text-oj-forest">Quick Actions</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {quickActions.map((action, idx) => (
            <Link
              key={idx}
              href={action.href}
              className="group flex flex-col justify-between border border-oj-forest/10 bg-white/60 p-4 transition-colors hover:border-oj-gold hover:bg-white"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-lg">{action.icon}</span>
                  <h3 className="font-body text-base font-600 text-oj-forest group-hover:text-oj-gold">
                    {action.title}
                  </h3>
                </div>
                <p className="mt-2 font-body text-xs text-oj-ink/75">{action.desc}</p>
              </div>
              <span className="mt-4 inline-block font-body text-xs font-600 text-oj-gold">
                Open module →
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Recent Content Activity Table */}
      <section className="border border-oj-forest/15 bg-white/40 p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-xl font-500 text-oj-forest">Recent Content Updates</h2>
          <Link href="/admin/cms/create-blog">
            <AButton>+ Create New Post</AButton>
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left font-body text-sm">
            <thead>
              <tr className="border-b border-oj-forest/15">
                <th className="px-3 py-2 text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">Title</th>
                <th className="px-3 py-2 text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">Type</th>
                <th className="px-3 py-2 text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">Last Updated</th>
                <th className="px-3 py-2 text-[10px] font-700 uppercase tracking-[0.2em] text-oj-forest/80">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-oj-forest/10">
              {recentContent.map((item, idx) => (
                <tr key={idx}>
                  <td className="px-3 py-2.5 font-600 text-oj-forest">{item.title}</td>
                  <td className="px-3 py-2.5 text-oj-ink/80">{item.type}</td>
                  <td className="px-3 py-2.5 text-oj-ink/70">{item.updated}</td>
                  <td className="px-3 py-2.5">
                    <span className="inline-block rounded bg-emerald-100 px-2 py-0.5 text-xs font-600 text-emerald-800">
                      {item.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
