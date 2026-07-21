import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth/session";
import { connectDb } from "@backend/lib/db";
import { formatPaise } from "@/lib/money";
import { OrderModel, SettingsModel } from "@backend/models";
import { PrintButton } from "@/components/admin/PrintButton";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ orderNumber: string }>;
}

/** Printable GST invoice (browser print → PDF). */
export default async function InvoicePage({ params }: PageProps) {
  await requireAdmin("/admin/orders");
  const { orderNumber } = await params;
  await connectDb();
  const [order, settings] = await Promise.all([
    OrderModel.findOne({ orderNumber }).lean(),
    SettingsModel.findOne({ key: "store" }).lean(),
  ]);
  if (!order) notFound();

  const a = order.amounts;
  const addr = order.shippingAddress;

  return (
    <div className="mx-auto max-w-2xl bg-white p-10 font-body text-sm text-oj-ink print:p-0">
      <div className="mb-4 flex justify-end print:hidden">
        <PrintButton />
      </div>
      <header className="flex items-start justify-between border-b border-oj-forest/20 pb-6">
        <div>
          <p className="font-display text-2xl uppercase tracking-[0.3em] text-oj-forest">
            {settings?.storeName ?? "OJAS"}
          </p>
          <p className="mt-1 text-xs text-oj-ink/75">
            {settings?.legalName}
            <br />
            {settings?.address?.line1}, {settings?.address?.city} {settings?.address?.postalCode}
            <br />
            {settings?.supportEmail}
          </p>
        </div>
        <div className="text-right">
          <p className="font-display text-xl text-oj-forest">Tax invoice</p>
          <p className="mt-1 text-xs text-oj-ink/75">
            {order.orderNumber}
            <br />
            {new Date(order.createdAt).toLocaleDateString("en-IN", { dateStyle: "long" })}
          </p>
        </div>
      </header>

      <section className="mt-6">
        <p className="text-[10px] font-700 uppercase tracking-[0.2em] text-oj-ink/75">Billed & shipped to</p>
        <p className="mt-1 leading-relaxed">
          {addr.fullName}
          <br />
          {addr.line1}
          {addr.line2 ? <>, {addr.line2}</> : null}
          <br />
          {addr.city}, {addr.state} {addr.postalCode} · {order.phone ?? ""}
          <br />
          {order.email}
        </p>
      </section>

      <table className="mt-8 w-full text-left">
        <thead>
          <tr className="border-b border-oj-forest/20">
            <th className="py-2 text-[10px] font-700 uppercase tracking-[0.2em] text-oj-ink/75">Item</th>
            <th className="py-2 text-right text-[10px] font-700 uppercase tracking-[0.2em] text-oj-ink/75">Qty</th>
            <th className="py-2 text-right text-[10px] font-700 uppercase tracking-[0.2em] text-oj-ink/75">Unit</th>
            <th className="py-2 text-right text-[10px] font-700 uppercase tracking-[0.2em] text-oj-ink/75">Amount</th>
          </tr>
        </thead>
        <tbody>
          {order.items.map((item) => (
            <tr key={item.variantSku} className="border-b border-oj-forest/10">
              <td className="py-2.5">
                {item.productName} <span className="text-oj-ink/75">({item.variantLabel})</span>
                <br />
                <span className="text-[11px] text-oj-ink/75">{item.variantSku}</span>
              </td>
              <td className="py-2.5 text-right">{item.quantity}</td>
              <td className="py-2.5 text-right">{formatPaise(item.unitPricePaise)}</td>
              <td className="py-2.5 text-right">{formatPaise(item.lineTotalPaise)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <dl className="ml-auto mt-6 flex w-64 flex-col gap-1.5">
        <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatPaise(a.subtotalPaise)}</dd></div>
        {a.discountPaise > 0 ? (
          <div className="flex justify-between"><dt>Discount {order.couponCode ? `(${order.couponCode})` : ""}</dt><dd>− {formatPaise(a.discountPaise)}</dd></div>
        ) : null}
        <div className="flex justify-between"><dt>Shipping</dt><dd>{a.shippingPaise === 0 ? "Free" : formatPaise(a.shippingPaise)}</dd></div>
        <div className="flex justify-between text-oj-ink/75"><dt>GST included</dt><dd>{formatPaise(a.taxPaise)}</dd></div>
        <div className="mt-1 flex justify-between border-t border-oj-forest/20 pt-2 font-700 text-oj-forest">
          <dt>Total {order.payment.provider === "cod" ? "(collect on delivery)" : "(paid)"}</dt>
          <dd>{formatPaise(a.totalPaise)}</dd>
        </div>
      </dl>

      <p className="mt-10 border-t border-oj-forest/10 pt-4 text-center text-[11px] text-oj-ink/75">
        Prices are inclusive of GST. Slow-crafted in Bengaluru.
      </p>
    </div>
  );
}
