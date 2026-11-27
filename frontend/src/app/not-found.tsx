import Link from "next/link";

/** Branded 404 — reached only after the redirect map found no match. */
export default function NotFound() {
  return (
    <main className="oj-storefront flex min-h-screen flex-col items-center justify-center gap-6 bg-oj-cream px-6 text-center">
      <p className="font-body text-[11px] font-600 uppercase tracking-[0.42em] text-oj-gold-text">404</p>
      <h1 className="max-w-lg font-display text-4xl font-500 leading-tight text-oj-forest">
        This page has drifted out of the ritual.
      </h1>
      <p className="max-w-md font-body text-sm font-300 leading-relaxed text-oj-ink/70">
        The address may have changed, or never existed. Everything worth finding is a step away.
      </p>
      <div className="flex flex-wrap justify-center gap-4">
        <Link
          href="/"
          className="border border-oj-forest bg-oj-forest px-8 py-3.5 font-body text-[11px] font-600 uppercase tracking-[0.28em] text-oj-sand transition-colors duration-500 hover:bg-oj-forest-deep"
        >
          Home
        </Link>
        <Link
          href="/shop"
          className="border border-oj-forest/30 px-8 py-3.5 font-body text-[11px] font-600 uppercase tracking-[0.28em] text-oj-forest transition-colors hover:border-oj-gold hover:text-oj-gold"
        >
          The shop
        </Link>
      </div>
    </main>
  );
}
