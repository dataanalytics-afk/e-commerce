export type DiscountRule = {
  kind: string; value: number; minSubtotal: number; maxDiscount: number | null;
  startsAt: Date | null; expiresAt: Date | null; usageLimit: number | null; usedCount: number; isActive: boolean;
};

/** Returns paise or null when a coupon cannot currently be redeemed. */
export function couponDiscount(rule: DiscountRule, subtotal: number, now = new Date()): number | null {
  if (!rule.isActive || subtotal < rule.minSubtotal || subtotal <= 0) return null;
  if (rule.startsAt && now < rule.startsAt) return null;
  if (rule.expiresAt && now >= rule.expiresAt) return null;
  if (rule.usageLimit !== null && rule.usedCount >= rule.usageLimit) return null;
  const raw = rule.kind === "percent" ? Math.floor(subtotal * rule.value / 100) : rule.kind === "fixed" ? rule.value : 0;
  return Math.max(0, Math.min(raw, rule.maxDiscount ?? raw, subtotal - 1));
}

/** Proportional discount allocation preserves the exact total in paise. */
export function allocateDiscount(grossLines: number[], discount: number): number[] {
  const subtotal = grossLines.reduce((sum, amount) => sum + amount, 0);
  let remaining = discount;
  return grossLines.map((amount, index) => {
    const share = index === grossLines.length - 1 ? remaining : Math.floor(discount * amount / subtotal);
    remaining -= share;
    return share;
  });
}
