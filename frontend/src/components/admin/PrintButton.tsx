"use client";

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="border border-oj-forest bg-oj-forest px-5 py-2.5 font-body text-[11px] font-600 uppercase tracking-[0.16em] text-oj-sand transition-colors hover:bg-oj-forest-deep"
    >
      Print
    </button>
  );
}
