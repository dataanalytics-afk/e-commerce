import { parse } from "dotenv";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
const serviceEnv = fileURLToPath(new URL("../../.env", import.meta.url));
const legacyEnv = fileURLToPath(new URL("../../../.env", import.meta.url));
// Prefer this service's configuration; keep the existing root .env working during the split.
const envFile = existsSync(serviceEnv) ? serviceEnv : legacyEnv;
const localEnv = existsSync(envFile) ? parse(readFileSync(envFile)) : {};
import { z } from "zod";

const boolFromEnv = z
  .string()
  .optional()
  .transform((v) => /^(1|true|yes|on)$/i.test(String(v ?? "").trim()));

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),

  PORT: z.coerce.number().int().positive().default(5000),

  RENDER_EXTERNAL_URL: z.string().url().optional(),

  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),

  JWT_SECRET: z.string().min(32, "JWT_SECRET must be at least 32 characters"),

  /** Comma-separated list, e.g. "http://localhost:3000,http://localhost:3001" */
  CORS_ORIGIN: z.string().default("http://localhost:3000,http://localhost:3001"),

  CLOUDINARY_CLOUD_NAME: z.string().min(1, "CLOUDINARY_CLOUD_NAME is required"),
  CLOUDINARY_API_KEY: z.string().min(1, "CLOUDINARY_API_KEY is required"),
  CLOUDINARY_API_SECRET: z.string().min(1, "CLOUDINARY_API_SECRET is required"),

  // ── MIS / Trackolap (all optional: the MIS module reports "not configured") ──
  TRACKOLAP_BASE_URL: z.string().url().default("https://app.trackolap.com/cust/1/api"),
  TRACKOLAP_API_KEY: z.string().default(""),
  TRACKOLAP_CID: z.string().default(""),
  /** Company id used for the employee list; falls back to TRACKOLAP_CID */
  TRACKOLAP_CID_EMPLOYEE: z.string().default(""),

  MIS_TIMEZONE: z.string().default("Asia/Kolkata"),
  /** Travel allowance in rupees per km */
  MIS_KM_RATE: z.coerce.number().positive().default(3.5),
  /** Run the hourly / close / morning jobs inside this server process */
  MIS_SCHEDULER_ENABLED: boolFromEnv,
  /**
   * Shared secret for POST /api/v1/mis/cron/tick (external cron). Empty =
   * endpoint disabled. Use a long random string (32+ chars).
   */
  CRON_SECRET: z.string().default(""),

  // ── Email (SMTP, e.g. Gmail/Workspace with an app password). Optional. ──
  SMTP_HOST: z.string().default(""),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  /** true for port 465 (implicit TLS); false uses STARTTLS on 587 */
  SMTP_SECURE: boolFromEnv,
  SMTP_USER: z.string().default(""),
  SMTP_PASS: z.string().default(""),
  /** e.g. "Oltimo MIS <mis@oltimo.co.in>" — defaults to SMTP_USER */
  MAIL_FROM: z.string().default(""),
  /** Brevo transactional email API key. Takes priority over SMTP when set. */
  BREVO_API_KEY: z.string().default(""),

  // Storefront providers. Empty values keep their endpoints unavailable.
  RAZORPAY_KEY_ID: z.string().default(""),
  RAZORPAY_KEY_SECRET: z.string().default(""),
  RAZORPAY_WEBHOOK_SECRET: z.string().default(""),
  SHIPPING_INCLUDED_IN_PRICES: boolFromEnv,
  SHIPROCKET_EMAIL: z.string().default(""),
  SHIPROCKET_PASSWORD: z.string().default(""),
  SHIPPING_ORIGIN_PIN: z.string().default(""),
  SHIPROCKET_PICKUP_LOCATION: z.string().default(""),
  SHIPPING_DEFAULT_WEIGHT_KG: z.coerce.number().positive().default(1),
  GST_SELLER_NAME: z.string().default(""),
  GST_SELLER_ADDRESS: z.string().default(""),
  GST_SELLER_GSTIN: z.string().default(""),
  GST_SELLER_STATE_CODE: z.string().default(""),
  GST_SELLER_STATE_NAME: z.string().default(""),
  GST_SIGNATORY_NAME: z.string().default(""),
  GST_SIGNATURE_IMAGE_BASE64: z.string().default(""),
  WHATSAPP_ACCESS_TOKEN: z.string().default(""),
  WHATSAPP_PHONE_NUMBER_ID: z.string().default(""),
  WHATSAPP_GRAPH_VERSION: z.string().default(""),
  WHATSAPP_ORDER_TEMPLATE: z.string().default(""),
  WHATSAPP_TEMPLATE_LANGUAGE: z.string().default("en_US"),

  // ── Google Sheets (read-only sources: Mittal Sales, Industrial Ajay) ──
  /** Service account email, e.g. crm-reader@project.iam.gserviceaccount.com */
  GOOGLE_SA_EMAIL: z.string().default(""),
  /** Its private key (the "private_key" from the JSON key file; \n escapes are fine) */
  GOOGLE_SA_PRIVATE_KEY: z.string().default(""),
  GOOGLE_OAUTH_CLIENT_ID: z.string().default(""),
  GOOGLE_OAUTH_CLIENT_SECRET: z.string().default(""),
  GOOGLE_OAUTH_REDIRECT_URI: z.string().default(""),
  GOOGLE_OAUTH_ALLOWED_EMAIL: z.string().email().default("data.analytics@oltimo.co.in"),
  MITTAL_SPREADSHEET_ID: z.string().default("1_g4UlzImfj209Sos4as5UqPFAoKWYa_C_vsBdnK-SpY"),
  MITTAL_SHEET_NAME: z.string().default("pending order new"),
  INDUSTRIAL_SPREADSHEET_ID: z.string().default("1Ha3G-ChRF_ZTb6HHGIaVrLt_1Tn4gjo2jtm1us-l14g"),
});

export const env = envSchema.parse({ ...localEnv, ...process.env });

export const corsOrigins = env.CORS_ORIGIN.split(",")
  .map((o) => o.trim())
  .filter(Boolean);

export const trackolapConfigured = Boolean(env.TRACKOLAP_API_KEY && env.TRACKOLAP_CID);

export const mailConfigured = Boolean(
  (env.BREVO_API_KEY && (env.MAIL_FROM || env.SMTP_USER)) ||
  (env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS),
);

export const googleSheetsConfigured = Boolean(
  (env.GOOGLE_SA_EMAIL && env.GOOGLE_SA_PRIVATE_KEY) ||
  (env.GOOGLE_OAUTH_CLIENT_ID && env.GOOGLE_OAUTH_CLIENT_SECRET && env.GOOGLE_OAUTH_REDIRECT_URI),
);
