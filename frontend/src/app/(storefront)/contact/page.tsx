import type { Metadata } from "next";
import { getSettings, getSystemPageSeo } from "@/lib/catalog";
import { seoToMetadata } from "@/lib/seo";
import { PageHero } from "@/components/layout/PageHero";
import { ContactForm } from "@/components/contact/ContactForm";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getSystemPageSeo("contact");
  return seoToMetadata(seo, {
    title: "Contact the Atelier | OJAS",
    description: "Write to us — a human answers within one business day.",
    path: "/contact",
  });
}

export default async function ContactPage() {
  const settings = await getSettings();
  const address = settings?.address;

  return (
    <div className="mx-auto max-w-5xl px-6 sm:px-8 py-[clamp(56px,8vw,112px)]">
      <PageHero
        eyebrow="Contact"
        title="Write to the atelier"
        intro="Questions about a formula, an order, or your scalp's opinion of the weather — all welcome."
      />
      <div className="grid gap-12 lg:grid-cols-3 lg:gap-16">
        <div className="lg:col-span-2">
          <ContactForm />
        </div>
        <aside aria-label="Contact details" className="h-fit rounded-[2px] border border-oj-taupe/40 bg-white p-8 sm:p-10 lg:sticky lg:top-28">
          <h2 className="oj-eyebrow border-b border-oj-taupe/30 pb-4">
            The atelier
          </h2>
          <div className="mt-6 flex flex-col gap-5 font-body text-[14px] font-300 leading-[1.8] text-oj-ink/80">
            {settings?.supportEmail ? (
              <p>
                <a href={`mailto:${settings.supportEmail}`} className="font-display text-[19px] text-oj-forest underline decoration-oj-taupe/60 underline-offset-[5px] transition-colors duration-300 hover:text-oj-gold-text hover:decoration-oj-gold">
                  {settings.supportEmail}
                </a>
              </p>
            ) : null}
            {settings?.phone ? <p>{settings.phone}</p> : null}
            {address ? (
              <address className="not-italic">
                {address.line1}
                {address.line2 ? <>, {address.line2}</> : null}
                <br />
                {address.city}, {address.state} {address.postalCode}
              </address>
            ) : null}
            <p className="border-t border-oj-taupe/30 pt-5 text-[12px] leading-[1.7] text-oj-muted">
              Replies within one business day, Monday to Saturday, 10:00–18:00 IST.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
