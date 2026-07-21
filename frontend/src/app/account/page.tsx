import Link from "next/link";
import { requireUser, isAdminRole } from "@/lib/auth/session";
import { connectDb } from "@backend/lib/db";
import { LoyaltyAccountModel } from "@backend/models/LoyaltyAccount";
import { SignOutButton } from "@/components/auth/SignOutButton";
import mongoose from "mongoose";

export const dynamic = "force-dynamic";

/**
 * Phase 1 account dashboard: proves protected routing + live DB data.
 * The full account experience (orders, addresses, wishlist, rewards) is
 * built out in Phases 2–4 per CLAUDE.md §3.12.
 */
export default async function AccountPage() {
  const user = await requireUser("/account");

  await connectDb();
  const loyalty = await LoyaltyAccountModel.findOne({
    user: new mongoose.Types.ObjectId(user.id),
  }).lean();

  return (
    <main className="min-h-screen bg-oj-cream px-6 py-16">
      <div className="mx-auto flex max-w-2xl flex-col gap-10">
        <header className="flex items-end justify-between gap-6">
          <div>
            <p className="font-body text-[11px] font-600 uppercase tracking-[0.42em] text-oj-gold">
              Your account
            </p>
            <h1 className="mt-2 font-display text-4xl font-500 text-oj-forest">
              Namaste, {user.name ?? "friend"}
            </h1>
          </div>
          <SignOutButton />
        </header>

        <section className="grid gap-4 border border-oj-forest/15 bg-white/40 p-8 font-body text-sm text-oj-ink sm:grid-cols-2">
          <div>
            <p className="text-[11px] font-600 uppercase tracking-[0.22em] text-oj-forest/80">Email</p>
            <p className="mt-1">{user.email}</p>
          </div>
          <div>
            <p className="text-[11px] font-600 uppercase tracking-[0.22em] text-oj-forest/80">
              Reward points
            </p>
            <p className="mt-1">{loyalty?.pointsBalance ?? 0} points</p>
          </div>
        </section>

        <div className="flex flex-wrap gap-4">
          <Link
            href="/account/orders"
            className="border border-oj-forest/30 px-6 py-3 font-body text-[11px] font-600 uppercase tracking-[0.22em] text-oj-forest transition-colors hover:border-oj-gold hover:text-oj-gold"
          >
            Order history
          </Link>
          <Link
            href="/wishlist"
            className="border border-oj-forest/30 px-6 py-3 font-body text-[11px] font-600 uppercase tracking-[0.22em] text-oj-forest transition-colors hover:border-oj-gold hover:text-oj-gold"
          >
            Wishlist
          </Link>
          <Link
            href="/rewards"
            className="border border-oj-forest/30 px-6 py-3 font-body text-[11px] font-600 uppercase tracking-[0.22em] text-oj-forest transition-colors hover:border-oj-gold hover:text-oj-gold"
          >
            Rewards
          </Link>
        </div>

        {isAdminRole(user.role) ? (
          <Link
            href="/admin"
            className="self-start border border-oj-forest bg-oj-forest px-6 py-3 font-body text-[11px] font-600 uppercase tracking-[0.22em] text-oj-sand transition-colors duration-500 hover:bg-oj-forest-deep"
          >
            Open admin panel
          </Link>
        ) : null}
      </div>
    </main>
  );
}
