import type { Metadata } from "next";
import Link from "next/link";
import { connectDb } from "@backend/lib/db";
import { CouponModel } from "@backend/models";
import { formatPaise } from "@/lib/money";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Coupons & Offers | OJAS",
  robots: { index: false, follow: false },
};

export default async function AccountCouponsPage() {
  await connectDb();
  const coupons = await CouponModel.find({ status: "active" }).sort({ createdAt: -1 }).lean();

  return (
    <main className="min-h-screen bg-oj-cream px-5 py-16 sm:px-8 lg:py-24">
      <div className="mx-auto flex max-w-3xl flex-col gap-10">
        <header>
          <p className="font-body text-[10.5px] font-600 uppercase tracking-[0.42em] text-oj-gold-text">
            Your account
          </p>
          <h1 className="mt-3 font-display text-[clamp(34px,4.5vw,52px)] font-400 leading-[1.05] text-oj-forest">Coupons &amp; Offers</h1>
          <Link
            href="/account"
            className="mt-3 inline-block font-body text-[11px] font-600 uppercase tracking-[0.18em] text-oj-muted oj-link transition-colors hover:text-oj-gold-text"
          >
            ← Back to account
          </Link>
        </header>

        {coupons.length === 0 ? (
          <div className="flex flex-col items-start gap-4 rounded-[2px] border border-oj-taupe/40 bg-white p-8">
            <p className="font-body text-sm font-300 text-oj-muted">
              No active store coupons currently available. Check back soon for seasonal promotional codes!
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {coupons.map((c) => (
              <div key={c._id.toString()} className="border border-dashed border-oj-gold bg-white p-6 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between border-b border-oj-taupe/40 pb-2 mb-3">
                    <span className="font-mono text-base font-700 text-oj-forest tracking-wider uppercase bg-oj-sand/60 px-2.5 py-1 rounded-[2px]">
                      {c.code}
                    </span>
                    <span className="font-body text-[10px] font-700 uppercase tracking-widest text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded-full">
                      Active
                    </span>
                  </div>
                  <p className="font-display text-[26px] font-400 leading-tight text-oj-forest">
                    {c.type === "percent"
                      ? `${(c.percentBps ?? 0) / 100}% OFF`
                      : c.type === "flat"
                        ? `${formatPaise(c.amountPaise ?? 0)} OFF`
                        : "Free Shipping"}
                  </p>
                  <p className="font-body text-xs text-oj-ink mt-1">
                    {c.minSubtotalPaise ? `Valid on orders above ${formatPaise(c.minSubtotalPaise)}` : "No minimum spend required"}
                  </p>
                </div>
                <div className="border-t border-oj-taupe/40 pt-3 flex items-center justify-between font-body text-xs text-oj-muted">
                  <span>Use at checkout</span>
                  <Link href="/shop" className="text-oj-forest font-600 underline">Shop Now →</Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
