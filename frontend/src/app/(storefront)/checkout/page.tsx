import type { Metadata } from "next";
import { getSessionUser } from "@/lib/auth/session";
import { getSystemPageSeo } from "@/lib/catalog";
import { seoToMetadata } from "@/lib/seo";
import { connectDb } from "@backend/lib/db";
import { UserModel } from "@backend/models";
import { CheckoutView } from "@/components/checkout/CheckoutView";
import type { AddressInput } from "@/lib/validation/checkout";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getSystemPageSeo("checkout");
  const metadata = seoToMetadata(seo, {
    title: "Checkout | OJAS",
    description: "Secure checkout — cards, UPI, netbanking and cash on delivery.",
    path: "/checkout",
  });
  return { ...metadata, robots: { index: false, follow: false } };
}

/** Guest and logged-in checkout both (CLAUDE.md §3.11); prefills for members. */
export default async function CheckoutPage() {
  const sessionUser = await getSessionUser();

  let prefill: { email: string; address: Partial<AddressInput> } | null = null;
  if (sessionUser?.email) {
    await connectDb();
    const user = await UserModel.findById(sessionUser.id).select("addresses").lean();
    const saved = user?.addresses.find((a) => a.isDefault) ?? user?.addresses[0];
    prefill = {
      email: sessionUser.email,
      address: saved
        ? {
            fullName: saved.fullName,
            phone: saved.phone,
            line1: saved.line1,
            line2: saved.line2 ?? "",
            city: saved.city,
            state: saved.state,
            postalCode: saved.postalCode,
            country: "IN",
          }
        : { fullName: sessionUser.name ?? "" },
    };
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-14">
      <header className="mb-10">
        <p className="font-body text-[11px] font-600 uppercase tracking-[0.42em] text-oj-gold">
          Checkout
        </p>
        <h1 className="mt-2 font-display text-4xl font-500 text-oj-forest">Almost yours</h1>
      </header>
      <CheckoutView prefill={prefill} />
    </div>
  );
}
