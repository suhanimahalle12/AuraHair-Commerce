import nodemailer, { type Transporter } from "nodemailer";
import { env } from "@/lib/env";
import { logger } from "@/lib/logger";

/**
 * Transactional email gateway. Prefers SMTP (Nodemailer) when SMTP_HOST/
 * SMTP_USER/SMTP_PASS are configured; falls back to Resend's HTTP API when
 * RESEND_API_KEY is set; otherwise (local dev) the full message is logged so
 * flows like password reset remain end-to-end testable without an email
 * account.
 */

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export interface EmailResult {
  delivered: boolean;
  transport: "smtp" | "resend" | "log";
  id?: string;
}

let smtpTransport: Transporter | null = null;

function getSmtpTransport(): Transporter | null {
  const { SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS } = env();
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) return null;

  if (!smtpTransport) {
    smtpTransport = nodemailer.createTransport({
      host: SMTP_HOST,
      port: SMTP_PORT ?? 587,
      secure: SMTP_SECURE ?? false,
      auth: { user: SMTP_USER, pass: SMTP_PASS },
    });
  }
  return smtpTransport;
}

export async function sendEmail(message: EmailMessage): Promise<EmailResult> {
  const { RESEND_API_KEY, EMAIL_FROM, SMTP_FROM } = env();

  const smtp = getSmtpTransport();
  if (smtp) {
    try {
      const info = await smtp.sendMail({
        from: SMTP_FROM || EMAIL_FROM,
        to: message.to,
        subject: message.subject,
        html: message.html,
        text: message.text,
      });
      logger.info({ to: message.to, id: info.messageId }, "email sent via smtp");
      return { delivered: true, transport: "smtp", id: info.messageId };
    } catch (err) {
      logger.error(
        { to: message.to, error: err instanceof Error ? err.message : "unknown error" },
        "SMTP send failed",
      );
      throw new Error("Email delivery failed (SMTP)");
    }
  }

  if (!RESEND_API_KEY) {
    logger.info(
      { to: message.to, subject: message.subject, text: message.text },
      "email transport not configured — logging message instead (set SMTP_HOST/SMTP_USER/SMTP_PASS or RESEND_API_KEY to send)",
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
