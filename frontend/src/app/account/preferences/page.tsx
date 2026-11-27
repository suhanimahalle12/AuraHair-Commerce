import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { CommunicationPreferences } from "@/components/account/CommunicationPreferences";

export const dynamic = "force-dynamic";

export default async function CommunicationPreferencesPage() {
  await requireUser("/account/preferences");

  return (
    <main className="min-h-screen bg-oj-cream px-5 py-16 sm:px-8 lg:py-24">
      <div className="mx-auto flex max-w-4xl flex-col gap-8">
        <div>
          <Link
            href="/account"
            className="font-body text-[11px] font-600 uppercase tracking-[0.18em] text-oj-muted hover:text-oj-gold-text"
          >
            ← Back to Account
          </Link>
          <h1 className="mt-3 font-display text-[clamp(30px,4vw,42px)] font-400 leading-tight text-oj-forest">
            Communication Preferences
          </h1>
          <p className="mt-1 font-body text-sm font-300 text-oj-muted">
            Manage your subscription preferences for email campaigns, promotional offers, hair tips, and push notifications.
          </p>
        </div>

        <CommunicationPreferences />
      </div>
    </main>
  );
}
