/**
 * The ONE money total function for proposals, bookings and invoices. Amounts are integer
 * paise. Order: line items × quantity, then discount (flat or percent), then optional tax.
 * Percent maths rounds half away from zero to the nearest paisa, once per step.
 */
export type LineItem = { unitPaise: number; quantity: number };
export type Discount = { type: "flat"; paise: number } | { type: "percent"; percent: number } | null;
/** Tax rate in basis points (1800 = 18%); null = no tax line. Never defaulted by the app. */
export type Totals = { subtotal: number; discount: number; taxable: number; tax: number; total: number };

function roundHalfAway(value: number): number {
  const abs = Math.floor(Math.abs(value) + 0.5 + 1e-9);
  return value < 0 ? -abs : abs;
}

export function computeTotals(items: LineItem[], discount: Discount = null, taxRateBp: number | null = null): Totals {
  const subtotal = items.reduce((sum, item) => sum + Math.round(item.unitPaise) * Math.max(0, Math.round(item.quantity)), 0);
  let off = 0;
  if (discount?.type === "flat") off = Math.max(0, Math.round(discount.paise));
  else if (discount?.type === "percent") off = roundHalfAway((subtotal * Math.max(0, Math.min(100, discount.percent))) / 100);
  off = Math.min(off, subtotal);
  const taxable = subtotal - off;
  const tax = taxRateBp && taxRateBp > 0 ? roundHalfAway((taxable * taxRateBp) / 10000) : 0;
  return { subtotal, discount: off, taxable, tax, total: taxable + tax };
}

/** A payment record as balances see it. Voided records never count; refunds subtract. */
export type PaymentLike = { amountPaise: number; type: "payment" | "refund"; voidedAt?: number | null };

/** Money received so far, derived from payment records only. */
export function receivedFrom(payments: PaymentLike[]): number {
  return payments.reduce((sum, p) => (p.voidedAt ? sum : sum + (p.type === "refund" ? -p.amountPaise : p.amountPaise)), 0);
}

/** Balance due = agreed total − received. Never stored, never typed. */
export function balanceDue(totalPaise: number, payments: PaymentLike[]): number {
  return totalPaise - receivedFrom(payments);
}
