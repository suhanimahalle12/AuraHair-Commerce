import Link from "next/link";
import { requireUser, isAdminRole } from "@/lib/auth/session";
import { connectDb } from "@backend/lib/db";
import { LoyaltyAccountModel, UserModel } from "@backend/models";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { AdminProfileView } from "@/components/admin/AdminProfileView";
import mongoose from "mongoose";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const sessionUser = await requireUser("/account");

  await connectDb();
  const [loyalty, userDoc] = await Promise.all([
    LoyaltyAccountModel.findOne({ user: new mongoose.Types.ObjectId(sessionUser.id) }).lean(),
    UserModel.findById(sessionUser.id).select("name email phone role image active createdAt updatedAt addresses").lean(),
  ]);

  // If user is an Admin, render the dedicated Admin Profile Page
  if (isAdminRole(sessionUser.role)) {
    const adminUser = {
      id: sessionUser.id,
      name: userDoc?.name ?? sessionUser.name ?? "Admin User",
      email: userDoc?.email ?? sessionUser.email ?? "admin@ojashaircare.com",
      phone: userDoc?.phone ?? "",
      role: sessionUser.role,
      image: userDoc?.image ?? "",
      active: userDoc?.active !== false,
      createdAt: userDoc?.createdAt ? new Date(userDoc.createdAt).toISOString() : undefined,
      updatedAt: userDoc?.updatedAt ? new Date(userDoc.updatedAt).toISOString() : undefined,
    };

    return <AdminProfileView initialUser={adminUser} />;
  }

  // Standard Customer Account Portal
  const defaultAddress = userDoc?.addresses?.find((a) => a.isDefault) ?? userDoc?.addresses?.[0];
  const userPhone = userDoc?.phone || defaultAddress?.phone || "Not specified";

  const ACCOUNT_NAV_CARDS = [
    {
      title: "Your Orders",
      subtitle: "Track, return, buy again & view invoices",
      href: "/account/orders",
      icon: "📦",
    },
    {
      title: "Returns & Refunds",
      subtitle: "RMA status tracking & refund history",
      href: "/account/returns",
      icon: "🔄",
    },
    {
      title: "Saved Addresses",
      subtitle: "Manage delivery addresses & defaults",
      href: "/account/addresses",
      icon: "🏠",
    },
    {
      title: "Gift Cards",
      subtitle: "Check balance, redeem cards & history",
      href: "/account/gift-cards",
      icon: "🎁",
    },
    {
      title: "Coupons & Offers",
      subtitle: "Exclusive promo codes & discount vouchers",
      href: "/account/coupons",
      icon: "🎟️",
    },
    {
      title: "Wishlist",
      subtitle: "Your saved rituals & favorite products",
      href: "/wishlist",
      icon: "❤️",
    },
    {
      title: "Rewards & Loyalty",
      subtitle: "Earned points & redeemable perks",
      href: "/rewards",
      icon: "✨",
    },
    {
      title: "Account Settings",
      subtitle: "Personal profile details & security",
      href: "/account/settings",
      icon: "⚙️",
    },
  ];

  return (
    <main className="min-h-screen bg-oj-cream px-5 py-16 sm:px-8 lg:py-24">
      <div className="mx-auto flex max-w-5xl flex-col gap-10">
        {/* Account Header */}
        <header className="flex flex-wrap items-end justify-between gap-6 border-b border-oj-taupe/40 pb-8">
          <div>
            <p className="font-body text-[10.5px] font-600 uppercase tracking-[0.42em] text-oj-gold-text">
              Customer Portal
            </p>
            <h1 className="mt-3 font-display text-[clamp(34px,4.5vw,52px)] font-400 leading-[1.05] text-oj-forest">
              Namaste, {sessionUser.name ?? "Friend"}
            </h1>
            <p className="mt-1 font-body text-sm font-300 text-oj-muted">
              Manage your orders, addresses, rewards, and account settings.
            </p>
          </div>
          <div className="flex items-center gap-4">
            <SignOutButton />
          </div>
        </header>

        {/* Customer Profile Summary Card */}
        <section className="grid gap-6 rounded-[2px] border border-oj-taupe/40 bg-white p-6 font-body text-sm text-oj-ink sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="text-[10px] font-600 uppercase tracking-[0.26em] text-oj-muted">Full Name</p>
            <p className="mt-1 font-600 text-oj-forest">{sessionUser.name || "Customer"}</p>
          </div>
          <div>
            <p className="text-[10px] font-600 uppercase tracking-[0.26em] text-oj-muted">Email Address</p>
            <p className="mt-1 font-500 text-oj-ink">{sessionUser.email}</p>
          </div>
          <div>
            <p className="text-[10px] font-600 uppercase tracking-[0.26em] text-oj-muted">Mobile Number</p>
            <p className="mt-1 font-500 text-oj-ink">{userPhone}</p>
          </div>
          <div>
            <p className="text-[10px] font-600 uppercase tracking-[0.26em] text-oj-muted">Reward Points</p>
            <p className="mt-1 font-bold text-oj-gold-text text-base">✨ {loyalty?.pointsBalance ?? 0} Points</p>
          </div>
        </section>

        {/* 8-Card Responsive Navigation Grid */}
        <section className="flex flex-col gap-4">
          <h2 className="font-display text-[26px] font-400 leading-tight text-oj-forest">Account Overview</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {ACCOUNT_NAV_CARDS.map((card) => (
              <Link
                key={card.href}
                href={card.href}
                className="group flex flex-col justify-between rounded-[2px] border border-oj-taupe/40 bg-white p-6 transition-all duration-300 hover:border-oj-gold hover:bg-white hover:shadow-[0_24px_48px_-28px_rgba(48,40,32,0.28)]"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-2xl">{card.icon}</span>
                    <span className="text-oj-muted transition-transform duration-300 group-hover:translate-x-1 group-hover:text-oj-gold-text">
                      →
                    </span>
                  </div>
                  <h3 className="mt-4 font-body text-base font-600 text-oj-forest group-hover:text-oj-gold-text">
                    {card.title}
                  </h3>
                  <p className="mt-1.5 font-body text-xs font-300 leading-relaxed text-oj-muted">
                    {card.subtitle}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
