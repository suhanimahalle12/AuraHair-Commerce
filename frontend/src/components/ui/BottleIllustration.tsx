/**
 * Pure-CSS bottle illustration — matches the reference UI design.
 * Used as a product image fallback when no photo has been uploaded,
 * and as the hero showcase bottle on the homepage.
 *
 * `accent` controls the bottle cap + label accent stripe color.
 * `nameDisplay` + `subtitleDisplay` are shown on the label.
 * `size` scales the whole illustration.
 */

interface BottleIllustrationProps {
  accent?: string;
  nameDisplay?: string;
  subtitleDisplay?: string;
  /** "sm" = product card, "md" = hero/PDP, "lg" = hero featured */
  size?: "sm" | "md" | "lg";
  className?: string;
  dark?: boolean;
}

const DIMS = {
  sm: { outer: "w-14 h-44", cap: "w-6 h-7", neck: "w-4 h-4" },
  md: { outer: "w-24 h-72", cap: "w-9 h-10", neck: "w-7 h-5" },
  lg: { outer: "w-32 h-[26rem]", cap: "w-12 h-14", neck: "w-9 h-5" },
};

export function BottleIllustration({
  accent = "var(--oj-bottle-accent, #1F3B2E)",
  nameDisplay = "Niśā",
  subtitleDisplay = "Overnight Elixir",
  size = "md",
  className = "",
  dark = false,
}: BottleIllustrationProps) {
  const d = DIMS[size];
  // Colours resolve from CSS variables set by the storefront theme
  // (.oj-storefront in globals.css); the fallbacks are the original values,
  // so surfaces outside the storefront render exactly as before.
  const bodyBg = dark
    ? "linear-gradient(150deg, var(--oj-bottle-dark-from, rgba(46,64,52,.92)), var(--oj-bottle-dark-to, rgba(22,40,31,.98)))"
    : "linear-gradient(150deg, var(--oj-bottle-from, #FBF8F1), var(--oj-bottle-to, #EFE6D4))";
  const textColor = dark ? "var(--oj-bottle-dark-text, #E8DFC8)" : "var(--oj-bottle-text, #1F3B2E)";
  const subColor = dark ? "var(--oj-bottle-dark-sub, #C6A667)" : "var(--oj-bottle-sub, #8a887e)";
  const fontSize = size === "sm" ? "text-sm" : size === "md" ? "text-xl" : "text-3xl";
  const subSize = size === "sm" ? "text-[5px]" : size === "md" ? "text-[7px]" : "text-[9px]";

  return (
    <div
      className={`flex flex-col items-center ${d.outer} ${className}`}
      style={{ filter: "drop-shadow(0 24px 28px var(--oj-bottle-shadow, rgba(22,40,31,0.24)))" }}
      aria-hidden="true"
    >
      {/* Cap */}
      <div
        className={`${d.cap} rounded-sm`}
        style={{ background: `linear-gradient(${accent}, color-mix(in srgb, ${accent} 70%, black))` }}
      />
      {/* Neck */}
      <div className={`${d.neck}`} style={{ background: "rgba(0,0,0,0.08)" }} />
      {/* Body */}
      <div
        className="flex-1 w-full rounded-[10px_10px_14px_14px] relative overflow-hidden"
        style={{
          background: bodyBg,
          boxShadow: dark
            ? "inset 12px 0 24px rgba(255,255,255,0.14), inset -14px 0 30px rgba(0,0,0,0.4)"
            : "inset 8px 0 16px rgba(255,255,255,0.7), inset -10px 0 20px var(--oj-bottle-inset, rgba(31,59,46,0.12))",
        }}
      >
        {/* Highlight streak */}
        <div
          className="absolute left-3 top-5 bottom-5 w-2.5 rounded-full"
          style={{
            background: dark
              ? "linear-gradient(rgba(255,255,255,0.28), transparent)"
              : "linear-gradient(rgba(255,255,255,0.6), transparent)",
          }}
        />
        {/* Label */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
          <div
            className="mb-1.5 mx-auto"
            style={{ height: 2, width: 24, background: accent }}
          />
          <div
            className={`font-display ${fontSize} leading-tight`}
            style={{ color: textColor, fontStyle: "italic" }}
          >
            {nameDisplay}
          </div>
          <div
            className={`${subSize} uppercase tracking-[0.26em] mt-1`}
            style={{ color: subColor }}
          >
            {subtitleDisplay}
          </div>
        </div>
      </div>
    </div>
  );
}
