import type { Metadata } from "next";
import Link from "next/link";
import { Types } from "mongoose";
import { getSessionUser } from "@/lib/auth/session";
import { getSettings, getSystemPageSeo } from "@/lib/catalog";
import { seoToMetadata } from "@/lib/seo";
import { connectDb } from "@backend/lib/db";
import { LoyaltyAccountModel, LoyaltyTransactionModel } from "@backend/models";
import { Reveal } from "@/components/ui/Reveal";
import { RedeemPanel } from "@/components/rewards/RedeemPanel";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getSystemPageSeo("rewards");
  return seoToMetadata(seo, {
    title: "OJAS Rewards",
    description: "Earn points on every ritual; redeem them as you please.",
    path: "/rewards",
  });
}

export default async function RewardsPage() {
  const [settings, sessionUser] = await Promise.all([getSettings(), getSessionUser()]);
  const loyalty = settings?.loyalty;
  const tiers = [...(loyalty?.tiers ?? [])].sort((a, b) => a.minLifetimePoints - b.minLifetimePoints);

  let account = null;
  let transactions: { type: string; points: number; note?: string; createdAt: Date }[] = [];
  if (sessionUser) {
    await connectDb();
    account = await LoyaltyAccountModel.findOne({
      user: new Types.ObjectId(sessionUser.id),
    }).lean();
    if (account) {
      transactions = await LoyaltyTransactionModel.find({ account: account._id })
        .sort({ createdAt: -1 })
        .limit(10)
        .lean();
    }
  }

  const currentTier = account
    ? tiers.filter((t) => account!.lifetimePoints >= t.minLifetimePoints).at(-1)
    : null;

  return (
    <div>
      {/* ── Dark hero section ────────────────────────────────────────────── */}
      <section className="bg-oj-forest-deep text-oj-sand">
        <div className="mx-auto max-w-[900px] px-6 sm:px-8 py-[clamp(72px,10vw,140px)] text-center">
          <p className="mb-6 font-body text-[10.5px] font-600 uppercase tracking-[0.42em] text-oj-gold-light">
            OJAS Rewards
          </p>
          <h1 className="font-display font-400 leading-none text-oj-cream text-[clamp(44px,6.5vw,88px)]">
            Loyalty in ritual
          </h1>
          <p className="mt-7 mx-auto max-w-[520px] font-body text-base font-300 leading-[1.85] text-oj-sand/75 sm:text-lg">
            Earn {loyalty?.pointsPer100Rupees ?? 5} points for every ₹100 spent. Points become money off — quietly, whenever you choose.
          </p>
        </div>
      </section>

      {/* ── Member Panel or Sign In Callout ─────────────────────────────── */}
      <div className="mx-auto max-w-7xl px-6 sm:px-8 lg:px-12 py-16 lg:py-24">
        {account ? (
          <Reveal className="mb-14">
            {/* Stats row */}
            <section aria-label="Your balance" className="grid gap-px overflow-hidden border border-oj-taupe/40 rounded-[2px] bg-oj-taupe/40 sm:grid-cols-3">
              {[
                { label: "Points balance", value: String(account.pointsBalance) },
                { label: "Lifetime points", value: String(account.lifetimePoints) },
                { label: "Your tier", value: currentTier?.name ?? "Initiate" },
              ].map((stat) => (
                <div key={stat.label} className="bg-white p-10 text-center">
                  <p className="font-body text-[10.5px] font-600 uppercase tracking-[0.28em] text-oj-muted">
                    {stat.label}
                  </p>
                  <p className="mt-3 font-display text-[clamp(34px,4.5vw,52px)] font-400 leading-[1.05] text-oj-forest">{stat.value}</p>
                </div>
              ))}
            </section>
            
            {/* Redeem panel */}
            <div className="mt-8 border border-oj-taupe/40 bg-white rounded-[2px] p-8 sm:p-10">
              <h2 className="mb-6 font-display text-[28px] font-400 text-oj-forest">Redeem points</h2>
              <RedeemPanel
                balance={account.pointsBalance}
                paisePerPoint={loyalty?.redeemPaisePerPoint ?? 100}
              />
            </div>

            {/* Transactions activity list */}
            {transactions.length > 0 ? (
              <div className="mt-8 border border-oj-taupe/40 bg-white rounded-[2px] p-8 sm:p-10">
                <h2 className="mb-6 font-display text-[28px] font-400 text-oj-forest">Recent activity</h2>
                <ul className="flex flex-col gap-4">
                  {transactions.map((t, i) => (
                    <li key={i} className="flex items-center justify-between gap-4 border-b border-oj-taupe/40 pb-4 font-body text-sm last:border-0">
                      <span className="text-oj-muted">{t.note ?? t.type}</span>
                      <span className={t.points >= 0 ? "text-oj-forest font-600" : "text-oj-gold-text font-600"}>
                        {t.points >= 0 ? "+" : ""}
                        {t.points} pts
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </Reveal>
        ) : (
          <Reveal className="mb-14 flex flex-col items-center gap-5 border border-oj-taupe/40 bg-white rounded-[2px] p-10 text-center sm:p-14">
            <h2 className="font-display text-[clamp(28px,3.5vw,38px)] font-400 italic text-oj-forest">Your points are waiting</h2>
            <p className="max-w-md font-body text-sm font-300 leading-relaxed text-oj-muted">
              Sign in to see your balance, tier and redemption codes — every order earns.
            </p>
            <Link
              href="/account/login?callbackUrl=/rewards"
              className="mt-2 oj-wipe rounded-[2px] border border-oj-forest bg-oj-forest font-body text-[11px] font-600 uppercase tracking-[0.26em] text-oj-cream px-8 py-4"
            >
              Sign in
            </Link>
          </Reveal>
        )}

        {/* ── Tiers grid ──────────────────────────────────────────────────── */}
        <section aria-labelledby="tiers-heading" className="mt-20">
          <h2 id="tiers-heading" className="mb-12 text-center font-display text-[clamp(30px,4vw,44px)] font-400 text-oj-forest">
            The Three Tiers
          </h2>
          <div className="grid gap-6 md:grid-cols-3">
            {tiers.map((tier, i) => {
              const isActiveTier = currentTier?.key === tier.key;
              return (
                <Reveal key={tier.key} delay={i * 0.08}>
                  <div
                    className={`oj-lift flex h-full flex-col gap-6 border rounded-[2px] p-8 sm:p-10 hover:-translate-y-1 ${
                      isActiveTier
                        ? "border-oj-gold bg-oj-pearl"
                        : "border-oj-taupe/40 bg-white"
                    }`}
                  >
                    <div>
                      <h3 className="font-display text-[26px] font-400 leading-tight text-oj-forest">{tier.name}</h3>
                      <p className="mt-1.5 font-body text-[11px] font-600 uppercase tracking-[0.16em] text-oj-gold-text">
                        {tier.minLifetimePoints === 0
                          ? "From your first order"
                          : `${tier.minLifetimePoints.toLocaleString("en-IN")}+ lifetime points`}
                      </p>
                    </div>
                    <ul className="flex flex-col gap-3">
                      {tier.perks.map((perk) => (
                        <li key={perk} className="flex items-start gap-3 font-body text-sm font-300 leading-relaxed text-oj-ink">
                          <span aria-hidden="true" className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-oj-gold" />
                          {perk}
                        </li>
                      ))}
                    </ul>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </section>

        {/* ── Steps: How it works ─────────────────────────────────────────── */}
        <section aria-labelledby="earn-heading" className="mt-20 border-t border-oj-taupe/40 pt-14">
          <h2 id="earn-heading" className="mb-10 font-display text-[clamp(28px,3.5vw,38px)] font-400 leading-tight text-oj-forest">
            How it works
          </h2>
          <ol className="grid gap-8 font-body text-sm font-300 leading-relaxed text-oj-muted md:grid-cols-3">
            <li className="flex flex-col gap-2">
              <span className="font-display text-[24px] font-400 text-oj-forest">01 · Earn</span>
              <p>Every confirmed order earns {loyalty?.pointsPer100Rupees ?? 5} points per ₹100 — automatically, no cards to scan.</p>
            </li>
            <li className="flex flex-col gap-2">
              <span className="font-display text-[24px] font-400 text-oj-forest">02 · Grow</span>
              <p>Lifetime points raise your tier; tiers carry standing perks, not one-time gimmicks.</p>
            </li>
            <li className="flex flex-col gap-2">
              <span className="font-display text-[24px] font-400 text-oj-forest">03 · Redeem</span>
              <p>Convert points into a personal code worth ₹1 per point, applied at checkout whenever you choose.</p>
            </li>
          </ol>
        </section>
      </div>
    </div>
  );
}
