import Link from "next/link";

/** Shared shell for the public auth pages (login/register/forgot/reset). */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-oj-cream px-6 py-16">
      <Link
        href="/"
        className="mb-10 font-display text-4xl font-500 uppercase tracking-[0.34em] text-oj-forest"
      >
        Ojas
      </Link>
      <div className="w-full max-w-md border border-oj-forest/15 bg-white/40 p-8 sm:p-10">
        {children}
      </div>
      <p className="mt-8 max-w-md text-center font-body text-xs font-300 leading-relaxed text-oj-ink/60">
        Slow-crafted Ayurvedic haircare. Your details stay between us — see our privacy policy.
      </p>
    </main>
  );
}
