import { env } from "@/lib/env";
import { logger } from "@/lib/logger";

/**
 * Transactional email gateway. Uses Resend's HTTP API when RESEND_API_KEY is
 * configured; otherwise (local dev) the full message is logged so flows like
 * password reset remain end-to-end testable without an email account.
 * Branded HTML templates land in Phase 3; this transport layer is final.
 */

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export interface EmailResult {
  delivered: boolean;
  transport: "resend" | "log";
  id?: string;
}

export async function sendEmail(message: EmailMessage): Promise<EmailResult> {
  const { RESEND_API_KEY, EMAIL_FROM } = env();

  if (!RESEND_API_KEY) {
    logger.info(
      { to: message.to, subject: message.subject, text: message.text },
      "email transport not configured — logging message instead (set RESEND_API_KEY to send)",
    );
    return { delivered: false, transport: "log" };
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: EMAIL_FROM,
      to: [message.to],
      subject: message.subject,
      html: message.html,
      text: message.text,
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    logger.error({ status: response.status, body }, "Resend API rejected email");
    throw new Error(`Email delivery failed (${response.status})`);
  }

  const data = (await response.json()) as { id?: string };
  logger.info({ to: message.to, id: data.id }, "email sent");
  return { delivered: true, transport: "resend", id: data.id };
}
