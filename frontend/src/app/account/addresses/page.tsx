import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { connectDb } from "@backend/lib/db";
import { UserModel } from "@backend/models";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Saved Addresses | OJAS",
  robots: { index: false, follow: false },
};

export default async function AccountAddressesPage() {
  const sessionUser = await requireUser("/account/addresses");

  await connectDb();
  const user = await UserModel.findById(sessionUser.id).select("addresses").lean();
  const addresses = user?.addresses || [];

  return (
    <main className="min-h-screen bg-oj-cream px-5 py-16 sm:px-8 lg:py-24">
      <div className="mx-auto flex max-w-3xl flex-col gap-10">
        <header>
          <p className="font-body text-[10.5px] font-600 uppercase tracking-[0.42em] text-oj-gold-text">
            Your account
          </p>
          <h1 className="mt-3 font-display text-[clamp(34px,4.5vw,52px)] font-400 leading-[1.05] text-oj-forest">Saved Addresses</h1>
          <Link
            href="/account"
            className="mt-3 inline-block font-body text-[11px] font-600 uppercase tracking-[0.18em] text-oj-muted oj-link transition-colors hover:text-oj-gold-text"
          >
            ← Back to account
          </Link>
        </header>

        {addresses.length === 0 ? (
          <div className="flex flex-col items-start gap-4 rounded-[2px] border border-oj-taupe/40 bg-white p-8">
            <p className="font-body text-sm font-300 text-oj-muted">
              No saved addresses found. Addresses saved during checkout will appear here for fast re-ordering.
            </p>
            <Link
              href="/shop"
              className="oj-wipe rounded-[2px] border border-oj-forest bg-oj-forest font-body text-[11px] font-600 uppercase tracking-[0.26em] text-oj-cream px-7 py-3.5"
            >
              Start shopping
            </Link>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2">
            {addresses.map((addr, idx) => (
              <div key={idx} className="rounded-[2px] border border-oj-taupe/40 bg-white p-6 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between border-b border-oj-taupe/40 pb-2 mb-3">
                    <span className="font-body text-xs font-700 uppercase tracking-wider text-oj-forest">
                      {addr.isDefault ? "★ Default Address" : `Address #${idx + 1}`}
                    </span>
                  </div>
                  <p className="font-body text-sm font-600 text-oj-forest">{addr.fullName}</p>
                  <p className="font-body text-xs text-oj-ink mt-1">{addr.line1}</p>
                  {addr.line2 ? <p className="font-body text-xs text-oj-ink">{addr.line2}</p> : null}
                  <p className="font-body text-xs text-oj-ink">
                    {addr.city}, {addr.state} {addr.postalCode}
                  </p>
                  <p className="font-body text-xs text-oj-muted mt-2 font-mono">📱 {addr.phone}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
