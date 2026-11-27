import Link from "next/link";

/** Shared shell for the public auth pages (login/register/forgot/reset). */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-[80vh] flex-col items-center justify-center bg-oj-cream px-5 py-20 sm:px-6 lg:py-28">
      <Link
        href="/"
        className="mb-12 pl-[0.34em] font-display text-[34px] font-400 uppercase leading-none tracking-[0.34em] text-oj-forest transition-colors duration-300 hover:text-oj-gold-text"
      >
        Ojas
      </Link>
      <div className="w-full max-w-[460px] rounded-[2px] border border-oj-taupe/40 bg-white p-8 shadow-[0_30px_60px_-40px_rgba(48,40,32,0.35)] sm:p-12">
        {children}
      </div>
      <p className="mt-10 max-w-sm text-center font-body text-xs font-300 leading-[1.8] text-oj-muted">
        Slow-crafted Ayurvedic haircare. Your details stay between us — see our privacy policy.
      </p>
    </main>
  );
}
