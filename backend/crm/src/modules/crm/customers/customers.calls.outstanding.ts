import { AppError } from "../../../shared/errors.js";

type Amounts = {
  orderValue?: string | null;
  previousPendingPayment?: string | null;
  paymentReceivedAtDelivery?: string | null;
  paymentReceived?: string | null;
};

function cents(value: string | null | undefined): bigint {
  if (value == null) return 0n;
  const negative = value.startsWith("-");
  const [whole, fraction = ""] = (negative ? value.slice(1) : value).split(".");
  const amount = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"));
  return negative ? -amount : amount;
}

function formatCents(total: bigint): string {
  const absolute = total < 0n ? -total : total;
  return `${total < 0n ? "-" : ""}${absolute / 100n}.${(absolute % 100n).toString().padStart(2, "0")}`;
}

export function currentOutstanding(initial: string | null, laterTotal: string): string | null {
  return initial == null ? null : formatCents(cents(initial) - cents(laterTotal));
}

export function assertFinancialPatchAllowed(current: Amounts | undefined, patch: Amounts, hasLaterPayments: boolean): void {
  if (!hasLaterPayments) return;
  const fields = ["orderValue", "previousPendingPayment", "paymentReceivedAtDelivery", "paymentReceived"] as const;
  for (const field of fields) {
    const before = current?.[field] ?? null;
    const after = patch[field];
    if (after !== undefined && (before == null || after == null ? before !== after : cents(before) !== cents(after))) {
      throw new AppError("Financial amounts cannot change after later payments have been recorded", 400);
    }
  }
}

export function outstandingForPatch(current: Amounts | undefined, patch: Amounts): string | null {
  const result = calculateNewOutstanding({ ...current, ...patch });
  if (result !== null && (cents(result) > 999999999999999999n || cents(result) < -999999999999999999n)) {
    throw new AppError("New outstanding exceeds numeric(18,2)", 400);
  }
  return result;
}

export function calculateNewOutstanding(amounts: Amounts): string | null {
  if (amounts.orderValue == null) return null;
  // Preserve the CRM's existing historical formula. The Mittal sheet treats previousPendingPayment
  // as a paid-note, not extra debt; changing this formula requires a deliberate data reconciliation.
  const total = cents(amounts.orderValue) + cents(amounts.previousPendingPayment)
    - cents(amounts.paymentReceivedAtDelivery) - cents(amounts.paymentReceived);
  return formatCents(total);
}
