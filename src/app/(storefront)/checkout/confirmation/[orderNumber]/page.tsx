import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSessionUser } from "@/lib/auth/session";
import { getOrderForConfirmation } from "@/lib/orders/orderService";
import { formatPaise } from "@/lib/money";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Order confirmed | OJAS",
  robots: { index: false, follow: false },
};

interface PageProps {
  params: Promise<{ orderNumber: string }>;
  searchParams: Promise<{ e?: string }>;
}

const STATUS_COPY: Record<string, { title: string; body: string }> = {
  pending: {
    title: "Almost there.",
    body: "Your order is saved and awaiting payment confirmation. This page will reflect it once the gateway confirms.",
  },
  paid: {
    title: "Your ritual is confirmed.",
    body: "Payment received. The atelier is preparing your order — a confirmation email is on its way.",
  },
  processing: {
    title: "Your ritual is confirmed.",
    body: "The atelier is preparing your order. You'll pay the courier on delivery — a confirmation email is on its way.",
  },
  payment_failed: {
    title: "Payment didn't complete.",
    body: "Your order is held for 60 minutes. You can retry payment from the cart, or reach us at care@ojas.in.",
  },
};

export default async function ConfirmationPage({ params, searchParams }: PageProps) {
  const { orderNumber } = await params;
  const { e: email } = await searchParams;
  const sessionUser = await getSessionUser();

  const order = await getOrderForConfirmation(orderNumber, {
    email,
    userId: sessionUser?.id,
  });
  if (!order) notFound();

  const copy = STATUS_COPY[order.status] ?? STATUS_COPY.paid!;
  const a = order.amounts;
  const isCod = order.payment.provider === "cod";

  return (
    <div className="mx-auto max-w-2xl px-6 py-20">
      <header className="mb-10 text-center">
        <p className="font-body text-[11px] font-600 uppercase tracking-[0.42em] text-oj-gold">
          Order {order.orderNumber}
        </p>
        <h1 className="mt-3 font-display text-4xl font-500 text-oj-forest">{copy.title}</h1>
        <p className="mx-auto mt-3 max-w-md font-body text-sm font-300 leading-relaxed text-oj-ink/70">
          {copy.body}
        </p>
      </header>

      <section aria-label="Order summary" className="border border-oj-forest/15 bg-white/40 p-8">
        <ul className="flex flex-col gap-3 border-b border-oj-forest/10 pb-5">
          {order.items.map((item) => (
            <li key={item.variantSku} className="flex justify-between gap-4 font-body text-sm text-oj-ink">
              <span className="text-oj-ink/80">
                {item.productName}{" "}
                <span className="text-oj-ink/75">· {item.variantLabel} × {item.quantity}</span>
              </span>
              <span>{formatPaise(item.lineTotalPaise)}</span>
            </li>
          ))}
        </ul>
        <dl className="flex flex-col gap-2.5 py-5 font-body text-sm text-oj-ink/80">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatPaise(a.subtotalPaise)}</dd></div>
          {a.discountPaise > 0 ? (
            <div className="flex justify-between text-oj-gold"><dt>Discount</dt><dd>− {formatPaise(a.discountPaise)}</dd></div>
          ) : null}
          <div className="flex justify-between">
            <dt>Shipping</dt>
            <dd>{a.shippingPaise === 0 ? "Complimentary" : formatPaise(a.shippingPaise)}</dd>
          </div>
          <div className="flex justify-between text-oj-ink/75">
            <dt>Includes GST</dt>
            <dd>{formatPaise(a.taxPaise)}</dd>
          </div>
        </dl>
        <div className="flex justify-between border-t border-oj-forest/10 pt-4">
          <span className="font-body text-[11px] font-700 uppercase tracking-[0.22em] text-oj-forest">
            {isCod ? "To pay on delivery" : "Paid"}
          </span>
          <span className="font-display text-2xl text-oj-forest">{formatPaise(a.totalPaise)}</span>
        </div>
        <p className="mt-6 font-body text-xs leading-relaxed text-oj-ink/75">
          Delivering to {order.shippingAddress.fullName}, {order.shippingAddress.line1}
          {order.shippingAddress.line2 ? `, ${order.shippingAddress.line2}` : ""},{" "}
          {order.shippingAddress.city}, {order.shippingAddress.state}{" "}
          {order.shippingAddress.postalCode}
          {order.shippingMethod?.name ? ` · ${order.shippingMethod.name} shipping` : ""}
        </p>
      </section>

      <div className="mt-10 flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
        <Link
          href="/track-order"
          className="border border-oj-forest bg-oj-forest px-8 py-3.5 font-body text-[11px] font-600 uppercase tracking-[0.28em] text-oj-sand transition-colors duration-500 hover:bg-oj-forest-deep"
        >
          Track your order
        </Link>
        <Link
          href="/shop"
          className="border border-oj-forest/30 px-8 py-3.5 font-body text-[11px] font-600 uppercase tracking-[0.28em] text-oj-forest transition-colors hover:border-oj-gold hover:text-oj-gold"
        >
          Continue browsing
        </Link>
      </div>
    </div>
  );
}
