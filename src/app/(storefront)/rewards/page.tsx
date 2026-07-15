import type { Metadata } from "next";
import Link from "next/link";
import { Types } from "mongoose";
import { getSessionUser } from "@/lib/auth/session";
import { getSettings, getSystemPageSeo } from "@/lib/catalog";
import { seoToMetadata } from "@/lib/seo";
import { connectDb } from "@/lib/db";
import { LoyaltyAccountModel, LoyaltyTransactionModel } from "@/models";
import { PageHero } from "@/components/layout/PageHero";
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
    <div className="mx-auto max-w-5xl px-6 py-14">
      <PageHero
        eyebrow="Rewards"
        title="Loyalty, measured in ritual"
        intro={`Earn ${loyalty?.pointsPer100Rupees ?? 5} points for every ₹100 spent. Points become money off — quietly, whenever you choose.`}
      />

      {account ? (
        <Reveal className="mb-14">
          <section aria-label="Your balance" className="grid gap-px overflow-hidden border border-oj-forest/15 bg-oj-forest/10 sm:grid-cols-3">
            {[
              { label: "Points balance", value: String(account.pointsBalance) },
              { label: "Lifetime points", value: String(account.lifetimePoints) },
              { label: "Your tier", value: currentTier?.name ?? "Initiate" },
            ].map((stat) => (
              <div key={stat.label} className="bg-oj-cream p-8 text-center">
                <p className="font-body text-[11px] font-600 uppercase tracking-[0.22em] text-oj-forest/80">
                  {stat.label}
                </p>
                <p className="mt-2 font-display text-4xl font-500 text-oj-forest">{stat.value}</p>
              </div>
            ))}
          </section>
          <div className="mt-8 border border-oj-forest/15 bg-white/40 p-8">
            <h2 className="mb-5 font-display text-2xl font-500 text-oj-forest">Redeem points</h2>
            <RedeemPanel
              balance={account.pointsBalance}
              paisePerPoint={loyalty?.redeemPaisePerPoint ?? 100}
            />
          </div>
          {transactions.length > 0 ? (
            <div className="mt-8 border border-oj-forest/15 bg-white/40 p-8">
              <h2 className="mb-5 font-display text-2xl font-500 text-oj-forest">Recent activity</h2>
              <ul className="flex flex-col gap-3">
                {transactions.map((t, i) => (
                  <li key={i} className="flex items-center justify-between gap-4 border-b border-oj-forest/10 pb-3 font-body text-sm last:border-0">
                    <span className="text-oj-ink/75">{t.note ?? t.type}</span>
                    <span className={t.points >= 0 ? "text-oj-forest" : "text-oj-gold"}>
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
        <Reveal className="mb-14 flex flex-col items-center gap-4 border border-oj-forest/15 bg-white/40 p-10 text-center">
          <p className="font-display text-2xl text-oj-forest">Your points are waiting.</p>
          <p className="max-w-md font-body text-sm font-300 text-oj-ink/70">
            Sign in to see your balance, tier and redemption codes — every order earns.
          </p>
          <Link
            href="/account/login?callbackUrl=/rewards"
            className="mt-2 border border-oj-forest bg-oj-forest px-8 py-3.5 font-body text-[11px] font-600 uppercase tracking-[0.28em] text-oj-sand transition-colors duration-500 hover:bg-oj-forest-deep"
          >
            Sign in
          </Link>
        </Reveal>
      )}

      <section aria-labelledby="tiers-heading">
        <h2 id="tiers-heading" className="mb-8 text-center font-display text-3xl font-500 text-oj-forest">
          The three tiers
        </h2>
        <div className="grid gap-6 md:grid-cols-3">
          {tiers.map((tier, i) => (
            <Reveal key={tier.key} delay={i * 0.08}>
              <div className={`flex h-full flex-col gap-4 border p-8 ${currentTier?.key === tier.key ? "border-oj-gold bg-oj-gold/5" : "border-oj-forest/15 bg-white/40"}`}>
                <div>
                  <h3 className="font-display text-2xl font-500 text-oj-forest">{tier.name}</h3>
                  <p className="mt-1 font-body text-[11px] font-600 uppercase tracking-[0.18em] text-oj-gold">
                    {tier.minLifetimePoints === 0
                      ? "From your first order"
                      : `${tier.minLifetimePoints.toLocaleString("en-IN")}+ lifetime points`}
                  </p>
                </div>
                <ul className="flex flex-col gap-2">
                  {tier.perks.map((perk) => (
                    <li key={perk} className="flex items-start gap-3 font-body text-sm font-300 text-oj-ink/80">
                      <span aria-hidden="true" className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-oj-gold" />
                      {perk}
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section aria-labelledby="earn-heading" className="mt-16 border-t border-oj-forest/10 pt-12">
        <h2 id="earn-heading" className="mb-6 font-display text-2xl font-500 text-oj-forest">
          How it works
        </h2>
        <ol className="grid gap-6 font-body text-sm font-300 leading-relaxed text-oj-ink/80 md:grid-cols-3">
          <li><span className="font-600 text-oj-forest">1 · Earn.</span> Every confirmed order earns {loyalty?.pointsPer100Rupees ?? 5} points per ₹100 — automatically, no cards to scan.</li>
          <li><span className="font-600 text-oj-forest">2 · Grow.</span> Lifetime points raise your tier; tiers carry standing perks, not one-time gimmicks.</li>
          <li><span className="font-600 text-oj-forest">3 · Redeem.</span> Convert points into a personal code worth ₹1 per point, applied at checkout whenever you choose.</li>
        </ol>
      </section>
    </div>
  );
}
