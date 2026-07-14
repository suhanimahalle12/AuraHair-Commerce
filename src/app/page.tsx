// Phase 0 boot page — replaced by the full Home experience in Phase 2.
// Exists so the scaffold has a verifiable, rendering root route using the
// brand token system end-to-end (fonts, colors, tracking scale).
export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-oj-cream px-6 text-center">
      <p className="font-body text-xs font-500 uppercase tracking-[0.42em] text-oj-gold">
        Ayurvedic Atelier
      </p>
      <h1 className="font-display text-6xl font-500 uppercase tracking-[0.34em] text-oj-forest">
        Ojas
      </h1>
      <p className="max-w-md font-body text-sm font-300 leading-relaxed text-oj-ink">
        The atelier is being prepared. Premium Ayurvedic haircare — oils, shampoos, serums, scalp
        treatments and masks — arriving with the full storefront.
      </p>
    </main>
  );
}
