import { getActiveAnnouncements, getPolicyLinks, getSettings } from "@/lib/catalog";
import { ToastProvider } from "@/components/ui/ToastProvider";
import { CartProvider } from "@/components/cart/CartProvider";
import { WishlistProvider } from "@/components/wishlist/WishlistProvider";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { AnnouncementBar } from "@/components/layout/AnnouncementBar";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const [announcements, settings, policies] = await Promise.all([
    getActiveAnnouncements(),
    getSettings(),
    getPolicyLinks(),
  ]);

  return (
    <div className="oj-storefront flex min-h-screen flex-col">
    <ToastProvider>
      <CartProvider>
        <WishlistProvider>
          <AnnouncementBar
            items={announcements.map((a) => ({ message: a.message, href: a.href ?? null }))}
          />
          <Header />
          <div className="min-h-screen flex-1 bg-oj-cream">{children}</div>
          <Footer
            storeName={settings?.storeName ?? "OJAS"}
            social={settings?.social ?? {}}
            policyLinks={policies.map((p) => ({
              label: p.title,
              href: `/policies/${p.slug}`,
            }))}
          />
          <CartDrawer />
        </WishlistProvider>
      </CartProvider>
    </ToastProvider>
    </div>
  );
}
