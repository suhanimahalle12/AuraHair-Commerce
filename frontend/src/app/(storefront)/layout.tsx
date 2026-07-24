import { getActiveAnnouncements, getPolicyLinks, getSettings } from "@/lib/catalog";
import { ToastProvider } from "@/components/ui/ToastProvider";
import { CartProvider } from "@/components/cart/CartProvider";
import { WishlistProvider } from "@/components/wishlist/WishlistProvider";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { AnnouncementBar } from "@/components/layout/AnnouncementBar";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";

/** Global storefront shell: announcement bar, sticky header, cart drawer, footer. */
export default async function StorefrontLayout({ children }: { children: React.ReactNode }) {
  const [announcements, settings, policies] = await Promise.all([
    getActiveAnnouncements(),
    getSettings(),
    getPolicyLinks(),
  ]);

  return (
    <ToastProvider>
      <CartProvider>
        <WishlistProvider>
          <AnnouncementBar
            items={announcements.map((a) => ({ message: a.message, href: a.href ?? null }))}
          />
          <Header />
          <main className="min-h-screen bg-oj-cream">{children}</main>
          <Footer
            storeName={settings?.storeName ?? "OJAS"}
            social={settings?.social ?? {}}
            policyLinks={policies.map((p) => ({
              // Reference-UI footer uses short labels: "Privacy Policy" → "Privacy".
              label: p.title.replace(/\s+(policy|of service)$/i, ""),
              href: `/policies/${p.slug}`,
            }))}
          />
          <CartDrawer />
        </WishlistProvider>
      </CartProvider>
    </ToastProvider>
  );
}
