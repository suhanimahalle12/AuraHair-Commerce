import { env } from "@/lib/env";
import { formatPaise } from "@/lib/money";
import { sendEmail } from "@/lib/email";
import { logger } from "@/lib/logger";
import type { Order } from "@backend/models/Order";

/**
 * Branded transactional order emails (inline styles — email clients ignore
 * stylesheets). Confirmation sends on payment/COD confirmation; the same
 * builder pattern serves shipped/delivered/refunded notices (admin, Phase 5).
 */

const PALETTE = {
  cream: "#F6F1E7",
  forest: "#1F3B2E",
  forestDeep: "#16281F",
  ink: "#26241F",
  gold: "#B0894F",
  sand: "#E8DFC8",
};

function moneyRow(label: string, value: string, bold = false): string {
  const weight = bold ? "font-weight:700;" : "";
  return `<tr>
    <td style="padding:6px 0;font-family:Georgia,serif;font-size:14px;color:${PALETTE.ink};${weight}">${label}</td>
    <td align="right" style="padding:6px 0;font-family:Georgia,serif;font-size:14px;color:${PALETTE.ink};${weight}">${value}</td>
  </tr>`;
}

export function buildOrderConfirmationEmail(order: Order): { subject: string; html: string; text: string } {
  const site = env().NEXT_PUBLIC_SITE_URL;
  const isCod = order.payment.provider === "cod";

  const itemsHtml = order.items
    .map(
      (item) => `<tr>
        <td style="padding:10px 0;border-bottom:1px solid ${PALETTE.sand};font-family:Georgia,serif;font-size:14px;color:${PALETTE.ink};">
          ${item.productName}<br/>
          <span style="font-size:12px;color:${PALETTE.gold};">${item.variantLabel} × ${item.quantity}</span>
        </td>
        <td align="right" style="padding:10px 0;border-bottom:1px solid ${PALETTE.sand};font-family:Georgia,serif;font-size:14px;color:${PALETTE.ink};">
          ${formatPaise(item.lineTotalPaise)}
        </td>
      </tr>`,
    )
    .join("");

  const a = order.amounts;
  const addr = order.shippingAddress;

  const html = `<!doctype html>
<html><body style="margin:0;padding:0;background:${PALETTE.cream};">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:${PALETTE.cream};padding:32px 16px;">
    <tr><td align="center">
      <table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;">
        <tr><td align="center" style="padding:24px 0;">
          <span style="font-family:Georgia,serif;font-size:26px;letter-spacing:10px;color:${PALETTE.forest};">OJAS</span><br/>
          <span style="font-family:Georgia,serif;font-size:10px;letter-spacing:4px;color:${PALETTE.gold};">AYURVEDIC ATELIER</span>
        </td></tr>
        <tr><td style="background:#ffffff;border:1px solid ${PALETTE.sand};padding:32px;">
          <h1 style="margin:0 0 8px;font-family:Georgia,serif;font-weight:normal;font-size:22px;color:${PALETTE.forest};">
            Your ritual is confirmed.
          </h1>
          <p style="margin:0 0 24px;font-family:Georgia,serif;font-size:14px;color:${PALETTE.ink};">
            Order <strong>${order.orderNumber}</strong> · ${isCod ? "Payable on delivery" : "Payment received"}
          </p>
          <table width="100%" cellpadding="0" cellspacing="0">${itemsHtml}</table>
          <table width="100%" cellpadding="0" cellspacing="0" style="margin-top:16px;">
            ${moneyRow("Subtotal", formatPaise(a.subtotalPaise))}
            ${a.discountPaise > 0 ? moneyRow("Discount", `− ${formatPaise(a.discountPaise)}`) : ""}
            ${moneyRow("Shipping", a.shippingPaise === 0 ? "Complimentary" : formatPaise(a.shippingPaise))}
            ${moneyRow(`Includes GST`, formatPaise(a.taxPaise))}
            ${moneyRow(isCod ? "To pay on delivery" : "Paid", formatPaise(a.totalPaise), true)}
          </table>
          <p style="margin:24px 0 0;font-family:Georgia,serif;font-size:13px;color:${PALETTE.ink};">
            <strong>Delivering to</strong><br/>
            ${addr.fullName}<br/>${addr.line1}${addr.line2 ? `, ${addr.line2}` : ""}<br/>
            ${addr.city}, ${addr.state} ${addr.postalCode}
          </p>
          <p style="margin:24px 0 0;">
            <a href="${site}/track-order" style="display:inline-block;background:${PALETTE.forest};color:${PALETTE.sand};font-family:Georgia,serif;font-size:12px;letter-spacing:3px;text-decoration:none;padding:12px 28px;">TRACK YOUR ORDER</a>
          </p>
        </td></tr>
        <tr><td align="center" style="padding:24px;font-family:Georgia,serif;font-size:11px;color:${PALETTE.ink};opacity:0.6;">
          Slow-crafted in Bengaluru · care@ojas.in
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;

  const text = [
    `OJAS — your ritual is confirmed.`,
    ``,
    `Order ${order.orderNumber} (${isCod ? "payable on delivery" : "payment received"})`,
    ``,
    ...order.items.map((i) => `- ${i.productName} (${i.variantLabel}) × ${i.quantity} — ${formatPaise(i.lineTotalPaise)}`),
    ``,
    `Subtotal: ${formatPaise(a.subtotalPaise)}`,
    ...(a.discountPaise > 0 ? [`Discount: -${formatPaise(a.discountPaise)}`] : []),
    `Shipping: ${a.shippingPaise === 0 ? "Complimentary" : formatPaise(a.shippingPaise)}`,
    `Includes GST: ${formatPaise(a.taxPaise)}`,
    `${isCod ? "To pay on delivery" : "Paid"}: ${formatPaise(a.totalPaise)}`,
    ``,
    `Delivering to: ${addr.fullName}, ${addr.line1}${addr.line2 ? `, ${addr.line2}` : ""}, ${addr.city}, ${addr.state} ${addr.postalCode}`,
    ``,
    `Track your order: ${site}/track-order`,
  ].join("\n");

  return { subject: `Your OJAS order ${order.orderNumber} is confirmed`, html, text };
}

/** Fire-and-log: an email hiccup must never fail the order itself. */
export async function sendOrderConfirmation(order: Order): Promise<void> {
  try {
    const message = buildOrderConfirmationEmail(order);
    await sendEmail({ to: order.email, ...message });
    logger.info({ orderNumber: order.orderNumber }, "order confirmation email dispatched");
  } catch (err) {
    logger.error({ err, orderNumber: order.orderNumber }, "order confirmation email failed");
  }
}

/* -------------------- lifecycle notices (admin-triggered) ------------------- */

function simpleNotice(order: Order, headline: string, body: string, cta?: { label: string; href: string }) {
  const site = env().NEXT_PUBLIC_SITE_URL;
  const html = `<!doctype html>
<html><body style="margin:0;padding:0;background:${PALETTE.cream};">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:${PALETTE.cream};padding:32px 16px;">
    <tr><td align="center">
      <table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;">
        <tr><td align="center" style="padding:24px 0;">
          <span style="font-family:Georgia,serif;font-size:26px;letter-spacing:10px;color:${PALETTE.forest};">OJAS</span>
        </td></tr>
        <tr><td style="background:#ffffff;border:1px solid ${PALETTE.sand};padding:32px;">
          <h1 style="margin:0 0 8px;font-family:Georgia,serif;font-weight:normal;font-size:22px;color:${PALETTE.forest};">${headline}</h1>
          <p style="margin:0 0 8px;font-family:Georgia,serif;font-size:14px;color:${PALETTE.ink};">Order <strong>${order.orderNumber}</strong></p>
          <p style="margin:0;font-family:Georgia,serif;font-size:14px;line-height:1.7;color:${PALETTE.ink};">${body}</p>
          ${cta ? `<p style="margin:24px 0 0;"><a href="${site}${cta.href}" style="display:inline-block;background:${PALETTE.forest};color:${PALETTE.sand};font-family:Georgia,serif;font-size:12px;letter-spacing:3px;text-decoration:none;padding:12px 28px;">${cta.label.toUpperCase()}</a></p>` : ""}
        </td></tr>
        <tr><td align="center" style="padding:24px;font-family:Georgia,serif;font-size:11px;color:${PALETTE.ink};opacity:0.6;">
          Slow-crafted in Bengaluru · care@ojas.in
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;
  const text = `OJAS — ${headline}\n\nOrder ${order.orderNumber}\n\n${body.replace(/<[^>]+>/g, "")}${cta ? `\n\n${cta.label}: ${site}${cta.href}` : ""}`;
  return { html, text };
}

export type LifecycleEmailKind = "shipped" | "delivered" | "refunded";

export async function sendOrderLifecycleEmail(order: Order, kind: LifecycleEmailKind): Promise<void> {
  const content: Record<LifecycleEmailKind, { subject: string; headline: string; body: string; cta?: { label: string; href: string } }> = {
    shipped: {
      subject: `Your OJAS order ${order.orderNumber} is on its way`,
      headline: "On its way.",
      body: `Your ritual has left the atelier${order.tracking?.number ? ` — courier reference <strong>${order.tracking.number}</strong>${order.tracking.carrier ? ` (${order.tracking.carrier})` : ""}` : ""}. ${
        order.shippingMethod?.etaDaysMin != null
          ? `Expect it within ${order.shippingMethod.etaDaysMin}–${order.shippingMethod.etaDaysMax} days.`
          : ""
      }`,
      cta: { label: "Track your order", href: "/track-order" },
    },
    delivered: {
      subject: `Your OJAS order ${order.orderNumber} has arrived`,
      headline: "It's home.",
      body: "Your ritual has been delivered. Begin slowly — the first evening is the best one. If anything arrived less than perfect, photograph it within 48 hours and write to care@ojas.in.",
    },
    refunded: {
      subject: `Your OJAS order ${order.orderNumber} has been refunded`,
      headline: "Refund issued.",
      body: "Your refund is on its way back to your original payment method and typically lands within 5–7 business days. Thank you for giving the ritual a try.",
    },
  };

  try {
    const c = content[kind];
    const built = simpleNotice(order, c.headline, c.body, c.cta);
    await sendEmail({ to: order.email, subject: c.subject, ...built });
    logger.info({ orderNumber: order.orderNumber, kind }, "order lifecycle email dispatched");
  } catch (err) {
    logger.error({ err, orderNumber: order.orderNumber, kind }, "order lifecycle email failed");
  }
}
