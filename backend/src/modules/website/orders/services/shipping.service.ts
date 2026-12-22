import { env } from "../../../../config/env.js";
import { OrderError } from "../../../../shared/errors.js";

type Courier = { courier_name?: string; rate?: number | string; etd?: string; cod?: number | boolean };
let tokenCache: { token: string; expires: number } | null = null;

export async function shiprocketToken() {
  if (!env.SHIPROCKET_EMAIL || !env.SHIPROCKET_PASSWORD || !/^[1-9]\d{5}$/.test(env.SHIPPING_ORIGIN_PIN)) {
    throw new OrderError("Delivery service check is not configured", 503);
  }
  if (tokenCache && tokenCache.expires > Date.now()) return tokenCache.token;
  const response = await fetch("https://apiv2.shiprocket.in/v1/external/auth/login", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: env.SHIPROCKET_EMAIL, password: env.SHIPROCKET_PASSWORD }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new OrderError("Delivery provider authentication failed", 502);
  const body = await response.json() as { token?: string };
  if (!body.token) throw new OrderError("Delivery provider returned no token", 502);
  tokenCache = { token: body.token, expires: Date.now() + 50 * 60_000 };
  return body.token;
}

export async function checkServiceability(pin: string, cod: boolean, weightKg = env.SHIPPING_DEFAULT_WEIGHT_KG) {
  if (!/^[1-9]\d{5}$/.test(pin)) throw new OrderError("Enter a valid 6-digit Indian PIN code", 400);
  const params = new URLSearchParams({
    pickup_postcode: env.SHIPPING_ORIGIN_PIN,
    delivery_postcode: pin,
    cod: cod ? "1" : "0",
    weight: String(weightKg),
  });
  const response = await fetch(`https://apiv2.shiprocket.in/v1/external/courier/serviceability/?${params}`, {
    headers: { Authorization: `Bearer ${await shiprocketToken()}`, Accept: "application/json" },
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new OrderError(`Delivery provider unavailable (${response.status})`, 502);
  const body = await response.json() as { data?: { available_courier_companies?: Courier[] } };
  const couriers = body.data?.available_courier_companies;
  if (!Array.isArray(couriers)) throw new OrderError("Delivery provider returned an unexpected response", 502);
  return {
    serviceable: couriers.length > 0,
    // Informational only: final charge and actual parcel weight are not yet known.
    couriers: couriers.map(c => ({ name: c.courier_name ?? "Courier", estimatedRateRupees: c.rate !== undefined && Number.isFinite(Number(c.rate)) ? Number(c.rate) : null, estimatedDelivery: c.etd ?? null })),
  };
}
