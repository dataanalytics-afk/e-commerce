import jwt from "jsonwebtoken";
import { env, googleSheetsConfigured } from "../config/env.js";
import { logger } from "../config/logger.js";
import { MisError } from "../modules/crm/mis/mis.errors.js";
import { oauthAccessToken, oauthConfigured } from "./google-oauth.service.js";

/**
 * Read-only Google Sheets access with a service account (no Google SDK needed:
 * the OAuth token is a signed JWT). Share each sheet with GOOGLE_SA_EMAIL as Viewer.
 *
 * Values are read UNFORMATTED with dates as serial numbers, so a date is a
 * plain calendar day — it can never shift with a timezone (the Apps Script
 * Mittal cache bug).
 */

const SCOPE = "https://www.googleapis.com/auth/spreadsheets.readonly";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const API = "https://sheets.googleapis.com/v4/spreadsheets";

let token: { value: string; exp: number } | null = null;

export type Cell = string | number | boolean | null;

function assertConfigured() {
  if (!googleSheetsConfigured) {
    throw new MisError(
      "Google Sheets is not connected. Set GOOGLE_SA_EMAIL and GOOGLE_SA_PRIVATE_KEY in the backend .env and share the sheet with that email.",
      503,
    );
  }
}

async function accessToken(): Promise<string> {
  assertConfigured();
  if (oauthConfigured()) return oauthAccessToken();
  if (token && token.exp - 60_000 > Date.now()) return token.value;

  const now = Math.floor(Date.now() / 1000);
  const assertion = jwt.sign(
    { iss: env.GOOGLE_SA_EMAIL, scope: SCOPE, aud: TOKEN_URL, iat: now, exp: now + 3600 },
    env.GOOGLE_SA_PRIVATE_KEY.replace(/\\n/g, "\n"),
    { algorithm: "RS256" },
  );
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion }),
    signal: AbortSignal.timeout(20_000),
  });
  const body = (await res.json().catch(() => ({}))) as { access_token?: string; expires_in?: number; error_description?: string };
  if (!res.ok || !body.access_token) {
    throw new MisError(`Google sign-in failed: ${body.error_description ?? res.status}`, 502);
  }
  token = { value: body.access_token, exp: Date.now() + (body.expires_in ?? 3600) * 1000 };
  return token.value;
}

async function get<T>(url: string): Promise<T> {
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${await accessToken()}` },
    signal: AbortSignal.timeout(30_000),
  });
  const body = (await res.json().catch(() => ({}))) as T & { error?: { message?: string; status?: string } };
  if (!res.ok) {
    const msg = body.error?.message ?? `HTTP ${res.status}`;
    logger.warn(`[sheets] ${res.status} ${msg}`);
    if (res.status === 403 || res.status === 404) {
      throw new MisError(`Cannot open the sheet (${msg}). Share it with ${env.GOOGLE_SA_EMAIL} as Viewer.`, 502);
    }
    throw new MisError(`Google Sheets error: ${msg}`, 502);
  }
  return body;
}

/** Tab names + sizes of a spreadsheet */
export async function listTabs(spreadsheetId: string) {
  const data = await get<{ sheets?: { properties: { title: string; gridProperties?: { rowCount?: number; columnCount?: number } } }[] }>(
    `${API}/${encodeURIComponent(spreadsheetId)}?fields=sheets.properties(title,gridProperties)`,
  );
  return (data.sheets ?? []).map((s) => ({
    name: s.properties.title,
    rowCount: s.properties.gridProperties?.rowCount ?? 0,
    colCount: s.properties.gridProperties?.columnCount ?? 0,
  }));
}

/** All values of one tab; `formatted` = as displayed in the sheet (strings) */
export async function readTab(spreadsheetId: string, tab: string, formatted = false): Promise<Cell[][]> {
  const range = `'${tab.replace(/'/g, "''")}'`;
  const qs = formatted
    ? "valueRenderOption=FORMATTED_VALUE"
    : "valueRenderOption=UNFORMATTED_VALUE&dateTimeRenderOption=SERIAL_NUMBER";
  const data = await get<{ values?: Cell[][] }>(
    `${API}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(range)}?${qs}`,
  );
  return data.values ?? [];
}

/** Sheets serial day number -> yyyy-MM-dd (serial 0 = 1899-12-30) */
export function serialToDay(serial: number): string {
  return new Date(Math.round((serial - 25569) * 86400000)).toISOString().slice(0, 10);
}

/** A cell that should be a date -> yyyy-MM-dd, or null */
export function cellToDay(v: Cell): string | null {
  if (v === null || v === "" || typeof v === "boolean") return null;
  // plausible date serials: 1954 … 2119
  if (typeof v === "number") return v > 20000 && v < 80000 ? serialToDay(v) : null;
  const s = v.trim();
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s);
  if (m) return `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
  // India: day first (also fixes the Apps Script reading 5/7 as May 7)
  m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/.exec(s);
  if (m) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  const t = Date.parse(s);
  if (!Number.isNaN(t)) {
    const d = new Date(t);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }
  return null;
}

/** Money/amount out of a cell, e.g. "₹1,25,000 received" -> 125000 */
export function parseAmount(v: Cell): number {
  if (typeof v === "number") return v;
  if (v === null || v === "" || typeof v === "boolean") return 0;
  const m = String(v).replace(/,/g, "").replace(/[₹$£€]/g, "").match(/-?\d+(\.\d+)?/);
  return m ? parseFloat(m[0]) || 0 : 0;
}

export const cellText = (v: Cell) => (v === null || v === undefined ? "" : String(v).trim());
