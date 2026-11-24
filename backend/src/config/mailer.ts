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
  if (!mailConfigured) return { sent: false, reason: "email not configured (SMTP_* in .env)" };
  const to = [...new Set(opts.to.map((a) => a.trim()).filter(Boolean))];
  if (!to.length) return { sent: false, reason: "no recipients set in Settings" };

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
