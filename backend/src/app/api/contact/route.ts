import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDb } from "@backend/lib/db";
import { jsonError, parseBody, withErrorHandling } from "@/lib/api";
import { clientIpFrom, rateLimit } from "@backend/lib/rateLimit";
import { emailSchema } from "@/lib/validation/auth";
import { sendEmail } from "@/lib/email";
import { logger } from "@/lib/logger";
import { ContactSubmissionModel, SettingsModel } from "@backend/models";

export const dynamic = "force-dynamic";

const contactSchema = z.object({
  name: z.string().trim().min(2, "Tell us your name").max(80),
  email: emailSchema,
  phone: z.string().trim().max(20).optional().or(z.literal("")),
  subject: z.string().trim().max(120).optional().or(z.literal("")),
  message: z.string().trim().min(10, "Add a little more detail").max(4000),
});

/** Contact form → stored in DB + emailed to the configured admin address (§3.18). */
export const POST = withErrorHandling("contact", async (request: Request) => {
  const ip = clientIpFrom(new Headers(request.headers));
  const limited = rateLimit(`contact:${ip}`, 5, 15 * 60 * 1000);
  if (!limited.ok) {
    return jsonError(429, "rate_limited", "Too many messages in a row — please try again shortly.");
  }

  const { data, response } = await parseBody(request, contactSchema);
  if (response) return response;

  await connectDb();
  await ContactSubmissionModel.create({
    name: data.name,
    email: data.email,
    phone: data.phone || undefined,
    subject: data.subject || undefined,
    message: data.message,
  });

  const settings = await SettingsModel.findOne({ key: "store" })
    .select("contactNotificationEmail supportEmail")
    .lean();
  const to = settings?.contactNotificationEmail || settings?.supportEmail;
  if (to) {
    try {
      await sendEmail({
        to,
        subject: `[OJAS contact] ${data.subject || "New message"} — from ${data.name}`,
        text: `From: ${data.name} <${data.email}>${data.phone ? ` · ${data.phone}` : ""}\n\n${data.message}`,
        html: `<p><strong>From:</strong> ${data.name} &lt;${data.email}&gt;${data.phone ? ` · ${data.phone}` : ""}</p><p>${data.message.replace(/\n/g, "<br/>")}</p>`,
      });
    } catch (err) {
      // The submission is stored either way; notification failure is logged, not surfaced.
      logger.error({ err }, "contact notification email failed");
    }
  }

  return NextResponse.json(
    { message: "Thank you — a human reads every message and replies within one business day." },
    { status: 201 },
  );
});
