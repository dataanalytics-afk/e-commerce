import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { env } from "../config/env.js";
import { pool } from "../config/database.js";
import { MisError } from "../modules/crm/mis/mis.errors.js";

const SCOPE = "https://www.googleapis.com/auth/spreadsheets.readonly openid email";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const key = createHash("sha256").update(env.JWT_SECRET).digest();
const connectionId = createHash("sha256").update(env.GOOGLE_OAUTH_REDIRECT_URI).digest("hex");
let cachedToken: { value: string; expires: number } | null = null;

export const oauthConfigured = () => Boolean(env.GOOGLE_OAUTH_CLIENT_ID && env.GOOGLE_OAUTH_CLIENT_SECRET && env.GOOGLE_OAUTH_REDIRECT_URI);

function encrypt(value: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const ciphertext = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), ciphertext].map((part) => part.toString("base64url")).join(".");
}

function decrypt(value: string) {
  const parts = value.split(".").map((part) => Buffer.from(part, "base64url"));
  if (parts.length !== 3 || parts[0].length !== 12 || parts[1].length !== 16) throw new MisError("Stored Google connection is invalid", 503);
  const decipher = createDecipheriv("aes-256-gcm", key, parts[0]);
  decipher.setAuthTag(parts[1]);
  return Buffer.concat([decipher.update(parts[2]), decipher.final()]).toString("utf8");
}

type StoredConnection = { connected_email: string; encrypted_refresh_token: string };
async function storedConnection(): Promise<StoredConnection | null> {
  const current = await pool.query<StoredConnection>("SELECT connected_email, encrypted_refresh_token FROM google_sheets_oauth_connections WHERE connection_id = $1", [connectionId]);
  if (current.rowCount) return current.rows[0];
  // Preserve a pre-upgrade connection only in the environment whose key can read it.
  const legacy = await pool.query<StoredConnection>("SELECT connected_email, encrypted_refresh_token FROM google_sheets_oauth WHERE id = 1");
  if (!legacy.rowCount) return null;
  try { decrypt(legacy.rows[0].encrypted_refresh_token); }
  catch { return null; }
  await pool.query(`INSERT INTO google_sheets_oauth_connections (connection_id, encrypted_refresh_token, connected_email)
    VALUES ($1, $2, $3) ON CONFLICT (connection_id) DO NOTHING`, [connectionId, legacy.rows[0].encrypted_refresh_token, legacy.rows[0].connected_email]);
  return legacy.rows[0];
}

export async function googleConnectionStatus() {
  if (!oauthConfigured()) return { configured: false, connected: false, email: null, redirectUri: null };
  const stored = await storedConnection();
  let connected = Boolean(stored);
  if (connected) {
    try { decrypt(stored!.encrypted_refresh_token); }
    catch { connected = false; }
  }
  return { configured: true, connected, email: connected ? stored!.connected_email : null, redirectUri: env.GOOGLE_OAUTH_REDIRECT_URI };
}

export async function googleAuthorizationUrl(userId: string) {
  if (!oauthConfigured()) throw new MisError("Set GOOGLE_OAUTH_CLIENT_ID, GOOGLE_OAUTH_CLIENT_SECRET and GOOGLE_OAUTH_REDIRECT_URI on the backend first", 503);
  const state = randomBytes(32).toString("base64url");
  const hash = createHash("sha256").update(state).digest("hex");
  await pool.query("DELETE FROM google_sheets_oauth_state WHERE expires_at < now()");
  await pool.query("INSERT INTO google_sheets_oauth_state (nonce_hash, expires_at, created_by) VALUES ($1, now() + interval '10 minutes', $2)", [hash, userId]);
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({ client_id: env.GOOGLE_OAUTH_CLIENT_ID, redirect_uri: env.GOOGLE_OAUTH_REDIRECT_URI, response_type: "code", scope: SCOPE, access_type: "offline", prompt: "consent", state, login_hint: env.GOOGLE_OAUTH_ALLOWED_EMAIL }).toString();
  return url.toString();
}

export async function finishGoogleAuthorization(code: string, state: string) {
  if (!oauthConfigured()) throw new MisError("Google OAuth is not configured", 503);
  const hash = createHash("sha256").update(state).digest("hex");
  const used = await pool.query("DELETE FROM google_sheets_oauth_state WHERE nonce_hash = $1 AND expires_at > now() RETURNING nonce_hash", [hash]);
  if (!used.rowCount) throw new MisError("Google connection request expired. Start again from CRM Settings.", 400);
  const response = await fetch(TOKEN_URL, {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: env.GOOGLE_OAUTH_CLIENT_ID, client_secret: env.GOOGLE_OAUTH_CLIENT_SECRET, code, grant_type: "authorization_code", redirect_uri: env.GOOGLE_OAUTH_REDIRECT_URI }),
    signal: AbortSignal.timeout(20_000),
  });
  const tokens = await response.json() as { access_token?: string; refresh_token?: string; error_description?: string };
  if (!response.ok || !tokens.access_token || !tokens.refresh_token) throw new MisError(`Google sign-in failed: ${tokens.error_description ?? "missing offline access"}`, 502);
  const profileResponse = await fetch("https://openidconnect.googleapis.com/v1/userinfo", { headers: { Authorization: `Bearer ${tokens.access_token}` }, signal: AbortSignal.timeout(20_000) });
  const profile = await profileResponse.json() as { email?: string; email_verified?: boolean };
  if (!profileResponse.ok || !profile.email_verified || profile.email?.toLowerCase() !== env.GOOGLE_OAUTH_ALLOWED_EMAIL.toLowerCase()) {
    throw new MisError(`Sign in with ${env.GOOGLE_OAUTH_ALLOWED_EMAIL} to connect these sheets`, 403);
  }
  await pool.query(`INSERT INTO google_sheets_oauth_connections (connection_id, encrypted_refresh_token, connected_email) VALUES ($1, $2, $3)
    ON CONFLICT (connection_id) DO UPDATE SET encrypted_refresh_token = EXCLUDED.encrypted_refresh_token, connected_email = EXCLUDED.connected_email, connected_at = now()`, [connectionId, encrypt(tokens.refresh_token), profile.email]);
  cachedToken = { value: tokens.access_token, expires: Date.now() + 50 * 60_000 };
}

export async function oauthAccessToken(): Promise<string> {
  if (cachedToken && cachedToken.expires > Date.now()) return cachedToken.value;
  if (!oauthConfigured()) throw new MisError("Google Sheets OAuth is not configured", 503);
  const stored = await storedConnection();
  if (!stored) throw new MisError("Connect Google Sheets from CRM Settings", 503);
  let refreshToken: string;
  try { refreshToken = decrypt(stored.encrypted_refresh_token); }
  catch { throw new MisError("Google connection cannot be decrypted. Reconnect it from CRM Settings.", 503); }
  const response = await fetch(TOKEN_URL, {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: env.GOOGLE_OAUTH_CLIENT_ID, client_secret: env.GOOGLE_OAUTH_CLIENT_SECRET, refresh_token: refreshToken, grant_type: "refresh_token" }),
    signal: AbortSignal.timeout(20_000),
  });
  const body = await response.json() as { access_token?: string; expires_in?: number; error_description?: string };
  if (!response.ok || !body.access_token) throw new MisError(`Google connection expired: ${body.error_description ?? "reconnect in CRM Settings"}`, 503);
  cachedToken = { value: body.access_token, expires: Date.now() + Math.max(60, (body.expires_in ?? 3600) - 60) * 1000 };
  return cachedToken.value;
}
