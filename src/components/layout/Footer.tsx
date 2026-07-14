import Link from "next/link";
import { NewsletterForm } from "@/components/layout/NewsletterForm";

interface FooterProps {
  storeName: string;
  social: { instagram?: string; facebook?: string; youtube?: string; x?: string; pinterest?: string };
}

const SHOP_LINKS = [
  { label: "All products", href: "/shop" },
  { label: "Collections", href: "/collections" },
  { label: "Hair concerns", href: "/concerns" },
  { label: "Ingredients", href: "/ingredients" },
  { label: "The Ritual quiz", href: "/ritual" },
];

const ATELIER_LINKS = [
  { label: "Journal", href: "/journal" },
  { label: "Rewards", href: "/rewards" },
  { label: "Track order", href: "/track-order" },
  { label: "FAQ", href: "/faq" },
  { label: "Contact", href: "/contact" },
];

const POLICY_LINKS = [
  { label: "Privacy", href: "/policies/privacy" },
  { label: "Terms", href: "/policies/terms" },
  { label: "Refunds", href: "/policies/refund" },
  { label: "Returns", href: "/policies/returns" },
  { label: "Shipping", href: "/policies/shipping" },
];

export function Footer({ storeName, social }: FooterProps) {
  const socialLinks = [
    { label: "Instagram", href: social.instagram },
    { label: "Facebook", href: social.facebook },
    { label: "YouTube", href: social.youtube },
    { label: "X", href: social.x },
    { label: "Pinterest", href: social.pinterest },
  ].filter((s): s is { label: string; href: string } => Boolean(s.href));

  return (
    <footer className="bg-oj-forest-deep text-oj-sand">
      <div className="mx-auto grid max-w-7xl gap-12 px-6 py-16 md:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col gap-5">
          <p className="font-display text-2xl font-500 uppercase tracking-[0.34em]">{storeName}</p>
          <p className="max-w-xs font-body text-sm font-300 leading-relaxed text-oj-sand/70">
            Small-batch Ayurvedic haircare from the Bengaluru atelier. Cold-infused, honestly
            claimed, slowly made.
          </p>
          <div className="flex flex-wrap gap-4">
            {socialLinks.map((s) => (
              <a
                key={s.label}
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                className="font-body text-[11px] font-600 uppercase tracking-[0.18em] text-oj-sand/70 transition-colors hover:text-oj-gold-light"
              >
                {s.label}
              </a>
            ))}
          </div>
        </div>

        <nav aria-label="Shop">
          <p className="mb-5 font-body text-[11px] font-700 uppercase tracking-[0.28em] text-oj-gold-light">
            Shop
          </p>
          <ul className="flex flex-col gap-3">
            {SHOP_LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="font-body text-sm font-300 text-oj-sand/80 transition-colors hover:text-oj-gold-light">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="The atelier">
          <p className="mb-5 font-body text-[11px] font-700 uppercase tracking-[0.28em] text-oj-gold-light">
            The atelier
          </p>
          <ul className="flex flex-col gap-3">
            {ATELIER_LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="font-body text-sm font-300 text-oj-sand/80 transition-colors hover:text-oj-gold-light">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex flex-col gap-5">
          <p className="font-body text-[11px] font-700 uppercase tracking-[0.28em] text-oj-gold-light">
            Letters from the atelier
          </p>
          <p className="font-body text-sm font-300 text-oj-sand/70">
            One considered email a month. No noise, ever.
          </p>
          <NewsletterForm source="footer" dark />
        </div>
      </div>

      <div className="border-t border-oj-sand/10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-6 py-6 text-center sm:flex-row sm:text-left">
          <nav aria-label="Policies" className="flex flex-wrap justify-center gap-5">
            {POLICY_LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="font-body text-[11px] font-500 uppercase tracking-[0.18em] text-oj-sand/60 transition-colors hover:text-oj-gold-light"
              >
                {l.label}
              </Link>
            ))}
          </nav>
          <p className="font-body text-[11px] tracking-[0.08em] text-oj-sand/50">
            UPI · Visa · Mastercard · Cash on delivery
          </p>
        </div>
      </div>
    </footer>
  );
}
