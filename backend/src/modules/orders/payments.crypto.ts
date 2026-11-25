import { createHmac, timingSafeEqual } from "node:crypto";

export function validHmac(message: string | Buffer, signature: string, secret: string) {
  if (!/^[a-f0-9]{64}$/i.test(signature) || !secret) return false;
  const actual = Buffer.from(signature, "hex");
  const expected = createHmac("sha256", secret).update(message).digest();
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
