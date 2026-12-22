/** GST inclusive line price in paise. Total is preserved after rounding. */
export function splitInclusiveTax(gross: number, rate: number, sameState: boolean) {
  const tax = Math.round(gross * rate / (100 + rate));
  const taxable = gross - tax;
  const cgst = sameState ? Math.floor(tax / 2) : 0;
  const sgst = sameState ? tax - cgst : 0;
  const igst = sameState ? 0 : tax;
  return { taxable, cgst, sgst, igst };
}
