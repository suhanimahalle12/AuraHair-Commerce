import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth/session";
import { connectDb } from "@backend/lib/db";
import { OrderModel, SettingsModel } from "@backend/models";
import { PrintButton } from "@/components/admin/PrintButton";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ orderNumber: string }>;
}

/** Printable packing slip — no prices, warehouse-friendly. */
export default async function PackingSlipPage({ params }: PageProps) {
  await requireAdmin("/admin/orders");
  const { orderNumber } = await params;
  await connectDb();
  const [order, settings] = await Promise.all([
    OrderModel.findOne({ orderNumber }).lean(),
    SettingsModel.findOne({ key: "store" }).lean(),
  ]);
  if (!order) notFound();
  const addr = order.shippingAddress;

  return (
    <div className="mx-auto max-w-2xl bg-white p-10 font-body text-sm text-oj-ink print:p-0">
      <div className="mb-4 flex justify-end print:hidden">
        <PrintButton />
      </div>
      <header className="flex items-start justify-between border-b border-oj-forest/20 pb-6">
        <p className="font-display text-2xl uppercase tracking-[0.3em] text-oj-forest">
          {settings?.storeName ?? "OJAS"}
        </p>
        <div className="text-right">
          <p className="font-display text-xl text-oj-forest">Packing slip</p>
          <p className="mt-1 text-xs text-oj-ink/75">{order.orderNumber}</p>
        </div>
      </header>

      <section className="mt-6">
        <p className="text-[10px] font-700 uppercase tracking-[0.2em] text-oj-ink/75">Deliver to</p>
        <p className="mt-1 text-base leading-relaxed">
          <strong>{addr.fullName}</strong>
          <br />
          {addr.line1}
          {addr.line2 ? <>, {addr.line2}</> : null}
          <br />
          {addr.city}, {addr.state} <strong>{addr.postalCode}</strong>
          <br />
          {order.phone ?? ""}
        </p>
      </section>

      <table className="mt-8 w-full text-left">
        <thead>
          <tr className="border-b border-oj-forest/20">
            <th className="py-2 text-[10px] font-700 uppercase tracking-[0.2em] text-oj-ink/75">SKU</th>
            <th className="py-2 text-[10px] font-700 uppercase tracking-[0.2em] text-oj-ink/75">Item</th>
            <th className="py-2 text-right text-[10px] font-700 uppercase tracking-[0.2em] text-oj-ink/75">Qty</th>
            <th className="py-2 text-right text-[10px] font-700 uppercase tracking-[0.2em] text-oj-ink/75">Packed</th>
          </tr>
        </thead>
        <tbody>
          {order.items.map((item) => (
            <tr key={item.variantSku} className="border-b border-oj-forest/10">
              <td className="py-3 text-[12px]">{item.variantSku}</td>
              <td className="py-3">
                {item.productName} ({item.variantLabel})
              </td>
              <td className="py-3 text-right text-base font-700">{item.quantity}</td>
              <td className="py-3 text-right">☐</td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="mt-8 text-xs text-oj-ink/75">
        {order.payment.provider === "cod" ? "⚠ CASH ON DELIVERY — collect payment." : "Prepaid order."}
        {order.shippingMethod?.name ? ` · ${order.shippingMethod.name} shipping` : ""}
      </p>
      <p className="mt-10 border-t border-oj-forest/10 pt-4 text-center text-[11px] text-oj-ink/75">
        Packed with intention. Check every seal twice.
      </p>
    </div>
  );
}
