"use client";

/** Live previews (§7A): Google SERP, social share card, AI quick-answer card. */

export function SerpPreview({
  title,
  description,
  path,
  siteUrl,
}: {
  title: string;
  description: string;
  path: string;
  siteUrl: string;
}) {
  const host = siteUrl.replace(/^https?:\/\//, "");
  return (
    <div className="border border-oj-forest/15 bg-white p-5" aria-label="Google preview">
      <p className="font-body text-[13px] text-[#202124]">
        {host}
        <span className="text-[#5f6368]">{path === "/" ? "" : path}</span>
      </p>
      <p className="mt-1 cursor-pointer truncate font-body text-[19px] leading-snug text-[#1a0dab]">
        {title || "Meta title appears here"}
      </p>
      <p className="mt-1 font-body text-[13px] leading-relaxed text-[#4d5156] line-clamp-2">
        {description || "The meta description appears here — write one that earns the click."}
      </p>
    </div>
  );
}

export function SharePreview({
  title,
  description,
  image,
  siteUrl,
}: {
  title: string;
  description: string;
  image?: string;
  siteUrl: string;
}) {
  return (
    <div className="max-w-sm overflow-hidden border border-oj-forest/20 bg-white" aria-label="Share preview">
      <div className="flex h-40 items-center justify-center bg-oj-sand/50">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element -- arbitrary preview URL, not optimized
          <img src={image} alt="" className="h-full w-full object-cover" />
        ) : (
          <span className="font-body text-xs text-oj-ink/40">No OG image set</span>
        )}
      </div>
      <div className="border-t border-oj-forest/10 p-3">
        <p className="font-body text-[10px] uppercase text-oj-ink/40">
          {siteUrl.replace(/^https?:\/\//, "")}
        </p>
        <p className="mt-0.5 font-body text-sm font-600 text-oj-ink line-clamp-1">
          {title || "Share title appears here"}
        </p>
        <p className="font-body text-xs text-oj-ink/75 line-clamp-2">
          {description || "Share description appears here."}
        </p>
      </div>
    </div>
  );
}

export function QuickAnswerPreview({ quickAnswer, label }: { quickAnswer: string; label: string }) {
  return (
    <div className="border border-oj-gold/40 bg-oj-gold/5 p-5" aria-label="Quick answer preview">
      <p className="font-body text-[10px] font-700 uppercase tracking-[0.2em] text-oj-gold">
        What AI engines will quote about “{label}”
      </p>
      <p className="mt-2 font-body text-sm leading-relaxed text-oj-ink">
        {quickAnswer || "Write a 1–3 sentence direct answer — this is what answer engines lift."}
      </p>
    </div>
  );
}
