import Link from "next/link";

/**
 * Footer per the reference UI (OJAS Storefront.dc.html): brand column with
 * blurb + circular social chips, then Shop / Atelier / Support link groups,
 * and a bottom bar with the © line and quick policy links. Policy links are
 * live from the DB — owner-created policies appear without a deploy.
 */

interface FooterProps {
  storeName: string;
  social: { instagram?: string; facebook?: string; youtube?: string; x?: string; pinterest?: string };
  /** Live policy pages from the DB — newly created policies appear without a deploy. */
  policyLinks: { label: string; href: string }[];
}

const SHOP_LINKS = [
  { label: "All Rituals", href: "/shop" },
  { label: "Collections", href: "/collections" },
  { label: "Shop by Concern", href: "/concerns" },
  { label: "Routine Builder", href: "/ritual" },
  { label: "Recently Viewed", href: "/recently-viewed" },
];

const ATELIER_LINKS = [
  { label: "Ingredients", href: "/ingredients" },
  { label: "Journal", href: "/journal" },
  { label: "Rewards", href: "/rewards" },
  { label: "Contact", href: "/contact" },
];

const SOCIAL_CHIPS: { key: keyof FooterProps["social"]; label: string; name: string }[] = [
  { key: "instagram", label: "Ig", name: "Instagram" },
  { key: "facebook", label: "Fb", name: "Facebook" },
  { key: "youtube", label: "Yt", name: "YouTube" },
  { key: "x", label: "X", name: "X" },
  { key: "pinterest", label: "Pi", name: "Pinterest" },
];

function FooterGroup({
  heading,
  links,
}: {
  heading: string;
  links: { label: string; href: string }[];
}) {
  return (
    <nav aria-label={heading}>
      <p className="mb-6 font-body text-[10.5px] font-600 uppercase tracking-[0.3em] text-oj-gold-light">
        {heading}
      </p>
      <ul className="flex flex-col gap-3.5">
        {links.map((l) => (
          <li key={l.href}>
            <Link
              href={l.href}
              className="oj-link font-body text-[13.5px] font-300 tracking-[0.01em] text-oj-sand/75 transition-colors duration-300 hover:text-oj-gold-light"
            >
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function Footer({ storeName, social, policyLinks }: FooterProps) {
  const socialChips = SOCIAL_CHIPS.map((c) => ({ ...c, href: social[c.key] })).filter(
    (c): c is (typeof SOCIAL_CHIPS)[number] & { href: string } => Boolean(c.href),
  );

  const supportLinks = [
    { label: "FAQ", href: "/faq" },
    { label: "Track Order", href: "/track-order" },
    ...policyLinks,
  ];

  // Reference bottom bar shows three quick policy links (Privacy · Terms · Shipping).
  const bottomLinks = policyLinks.slice(0, 3);

  return (
    <footer className="mt-auto bg-oj-forest-deep text-oj-sand/80">
      <div className="mx-auto grid max-w-7xl px-6 sm:px-8 lg:px-12 gap-12 pb-14 pt-[clamp(56px,8vw,104px)] md:grid-cols-2 lg:grid-cols-[1.8fr_1fr_1fr_1fr]">
        <div>
          <p className="pl-[0.32em] font-display text-[30px] font-400 uppercase leading-none tracking-[0.32em] text-oj-cream">
            {storeName}
          </p>
          <p className="mt-2 pl-[0.4em] font-body text-[8.5px] font-500 uppercase tracking-[0.4em] text-oj-gold-light">
            Ayurvedic Atelier
          </p>
          <p className="mt-7 max-w-[300px] font-body text-[13.5px] font-300 leading-[1.85] text-oj-sand/70">
            Small-batch Ayurvedic haircare, composed in the Bengaluru atelier and held to a modern
            clinical standard.
          </p>
          <div className="mt-8 flex gap-3">
            {socialChips.map((s) => (
              <a
                key={s.key}
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={s.name}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-oj-gold-light/25 font-body text-[11px] uppercase tracking-[0.06em] text-oj-gold-light transition-all duration-500 hover:-translate-y-0.5 hover:border-oj-gold-light hover:bg-oj-gold-light hover:text-oj-forest-deep"
              >
                {s.label}
              </a>
            ))}
          </div>
        </div>

        <FooterGroup heading="Shop" links={SHOP_LINKS} />
        <FooterGroup heading="Atelier" links={ATELIER_LINKS} />
        <FooterGroup heading="Support" links={supportLinks} />
      </div>

      <div className="border-t border-oj-gold-light/12">
        <div className="mx-auto flex max-w-7xl px-6 sm:px-8 lg:px-12 flex-col items-center justify-between gap-4 py-6 text-center sm:flex-row sm:text-left">
          <p className="font-body text-[11px] tracking-[0.08em] text-oj-sand/60">
            © {new Date().getFullYear()} {storeName} Ayurvedic Atelier · Made in India
          </p>
          <nav aria-label="Policies" className="flex flex-wrap justify-center gap-6">
            {bottomLinks.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="font-body text-[11px] tracking-[0.08em] text-oj-sand/60 transition-colors duration-300 hover:text-oj-gold-light"
              >
                {l.label}
              </Link>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  );
}
