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
    <div className="mx-auto max-w-5xl px-6 py-14">
      <PageHero
        eyebrow="Contact"
        title="Write to the atelier"
        intro="Questions about a formula, an order, or your scalp's opinion of the weather — all welcome."
      />
      <div className="grid gap-12 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <ContactForm />
        </div>
        <aside aria-label="Contact details" className="h-fit border border-oj-forest/15 bg-white/40 p-8">
          <h2 className="font-body text-[11px] font-700 uppercase tracking-[0.28em] text-oj-gold">
            The atelier
          </h2>
          <div className="mt-5 flex flex-col gap-4 font-body text-sm font-300 leading-relaxed text-oj-ink/80">
            {settings?.supportEmail ? (
              <p>
                <a href={`mailto:${settings.supportEmail}`} className="text-oj-forest underline-offset-4 hover:text-oj-gold hover:underline">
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
            <p className="text-xs text-oj-ink/75">
              Replies within one business day, Monday to Saturday, 10:00–18:00 IST.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
