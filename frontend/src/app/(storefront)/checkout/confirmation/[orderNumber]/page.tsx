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
    <div className="mx-auto max-w-2xl px-6 sm:px-8 py-20 lg:py-28">
      <header className="mb-14 text-center">
        <p className="font-body text-[10.5px] font-600 uppercase tracking-[0.42em] text-oj-gold-text">
          Order {order.orderNumber}
        </p>
        <h1 className="mt-4 font-display text-[clamp(34px,5vw,54px)] font-400 leading-tight text-oj-forest">{copy.title}</h1>
        <p className="mx-auto mt-4 max-w-md font-body text-sm font-300 leading-[1.8] text-oj-muted">
          {copy.body}
        </p>
      </header>

      <section aria-label="Order summary" className="rounded-[2px] border border-oj-taupe/40 bg-white p-7 sm:p-10">
        <ul className="flex flex-col gap-4 border-b border-oj-taupe/40 pb-6">
          {order.items.map((item) => (
            <li key={item.variantSku} className="flex justify-between gap-4 font-body text-sm text-oj-ink">
              <span className="text-oj-ink">
                {item.productName}{" "}
                <span className="text-oj-muted">· {item.variantLabel} × {item.quantity}</span>
              </span>
              <span>{formatPaise(item.lineTotalPaise)}</span>
            </li>
          ))}
        </ul>
        <dl className="flex flex-col gap-3.5 py-6 font-body text-sm text-oj-ink">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatPaise(a.subtotalPaise)}</dd></div>
          {a.discountPaise > 0 ? (
            <div className="flex justify-between text-oj-gold-text"><dt>Discount</dt><dd>− {formatPaise(a.discountPaise)}</dd></div>
          ) : null}
          <div className="flex justify-between">
            <dt>Shipping</dt>
            <dd>{a.shippingPaise === 0 ? "Complimentary" : formatPaise(a.shippingPaise)}</dd>
          </div>
          <div className="flex justify-between text-oj-muted">
            <dt>Includes GST</dt>
            <dd>{formatPaise(a.taxPaise)}</dd>
          </div>
        </dl>
        <div className="flex items-baseline justify-between border-t border-oj-taupe/40 pt-6">
          <span className="font-body text-[10.5px] font-600 uppercase tracking-[0.28em] text-oj-forest">
            {isCod ? "To pay on delivery" : "Paid"}
          </span>
          <span className="font-display text-[30px] leading-none text-oj-forest">{formatPaise(a.totalPaise)}</span>
        </div>
        <p className="mt-7 font-body text-xs font-300 leading-[1.8] text-oj-muted">
          Delivering to {order.shippingAddress.fullName}, {order.shippingAddress.line1}
          {order.shippingAddress.line2 ? `, ${order.shippingAddress.line2}` : ""},{" "}
          {order.shippingAddress.city}, {order.shippingAddress.state}{" "}
          {order.shippingAddress.postalCode}
          {order.shippingMethod?.name ? ` · ${order.shippingMethod.name} shipping` : ""}
        </p>
      </section>

      <div className="mt-12 flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
        <Link
          href="/track-order"
          className="oj-wipe rounded-[2px] border border-oj-forest bg-oj-forest px-8 py-4 font-body text-[11px] font-600 uppercase tracking-[0.28em] text-oj-cream"
        >
          Track your order
        </Link>
        <Link
          href="/shop"
          className="rounded-[2px] border border-oj-forest/25 px-8 py-4 font-body text-[11px] font-600 uppercase tracking-[0.28em] text-oj-forest transition-colors duration-500 hover:border-oj-forest hover:bg-oj-forest hover:text-oj-cream"
        >
          Continue browsing
        </Link>
      </div>
    </div>
  );
}
