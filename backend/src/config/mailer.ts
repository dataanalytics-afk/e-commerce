import nodemailer, { type Transporter } from "nodemailer";
import { env, mailConfigured } from "./env.js";
import { logger } from "./logger.js";

export type MailAttachment = { filename: string; content: Buffer; contentType?: string };

export type MailResult =
  | { sent: true; to: string[]; messageId: string }
  | { sent: false; reason: string };

let transporter: Transporter | null = null;

function getTransporter() {
  transporter ??= nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    requireTLS: !env.SMTP_SECURE,
    tls: { minVersion: "TLSv1.2", rejectUnauthorized: true },
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
  });
  return transporter;
}

function brevoSender() {
  const from = (env.MAIL_FROM || env.SMTP_USER).trim();
  const named = /^\s*(.*?)\s*<([^<>]+)>\s*$/.exec(from);
  return named ? { email: named[2].trim(), name: named[1].trim().replace(/^"|"$/g, "") } : { email: from };
}

async function sendViaBrevo(opts: Parameters<typeof sendMail>[0], to: string[]): Promise<MailResult> {
  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": env.BREVO_API_KEY, "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      sender: brevoSender(),
      to: to.map((email) => ({ email })),
      subject: opts.subject,
      htmlContent: opts.html,
      ...(opts.text ? { textContent: opts.text } : {}),
      ...(opts.attachments?.length ? { attachment: opts.attachments.map((a) => ({ name: a.filename, content: a.content.toString("base64") })) } : {}),
    }),
    signal: AbortSignal.timeout(20_000),
  });
  const body = await response.json().catch(() => ({})) as { messageId?: string; message?: string; code?: string };
  if (!response.ok) throw new Error(`Brevo email failed (${response.status}): ${body.message || body.code || "unknown error"}`);
  if (!body.messageId) throw new Error("Brevo accepted the request without a message ID");
  logger.info(`[mail] Brevo accepted "${opts.subject}" -> ${to.join(", ")}`);
  return { sent: true, to, messageId: body.messageId };
}

/**
 * Sends one email. Never throws for "not configured" / "no recipients" —
 * those come back as { sent: false } so scheduled jobs can record them.
 * Real SMTP failures do throw.
 */
export async function sendMail(opts: {
  to: string[];
  subject: string;
  html: string;
  text?: string;
  attachments?: MailAttachment[];
}): Promise<MailResult> {
  if (!mailConfigured) return { sent: false, reason: "email not configured (BREVO_API_KEY and MAIL_FROM, or SMTP_*)" };
  const to = [...new Set(opts.to.map((a) => a.trim()).filter(Boolean))];
  if (!to.length) return { sent: false, reason: "no recipients set in Settings" };

  if (env.BREVO_API_KEY) return sendViaBrevo(opts, to);

  const info = await getTransporter().sendMail({
    from: env.MAIL_FROM || env.SMTP_USER,
    to,
    subject: opts.subject,
    html: opts.html,
    text: opts.text,
    attachments: opts.attachments,
  });
  logger.info(`[mail] "${opts.subject}" -> ${to.join(", ")}`);
  return { sent: true, to, messageId: info.messageId };
}

export function describeMail(r: MailResult) {
  return r.sent ? `sent to ${r.to.join(", ")}` : `not sent: ${r.reason}`;
}
