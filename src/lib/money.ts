/**
 * Money is always an integer count of minor units (paise for INR). Never floats in storage.
 *
 * Rounding rule (applied once per line, when a typed amount is read): round half away
 * from zero to the nearest minor unit. Totals are sums of already-rounded lines.
 */
export const DEFAULT_CURRENCY = "INR";

/** Minor units per major unit for the currencies the studio can pick. */
const MINOR_DIGITS: Record<string, number> = { INR: 2, AED: 2, SAR: 2, QAR: 2, USD: 2, GBP: 2, EUR: 2, SGD: 2, KWD: 3, OMR: 3, BHD: 3 };

export function minorDigits(currency: string): number {
  return MINOR_DIGITS[currency] ?? 2;
}

/** Reads a typed amount ("1,50,000", "₹ 2500.5") into minor units. Empty → null; junk → NaN. */
export function parseMoney(text: string, currency = DEFAULT_CURRENCY): number | null {
  const cleaned = text.replace(/[^\d.-]/g, "");
  if (!cleaned) return null;
  if (!/^-?\d*(\.\d*)?$/.test(cleaned)) return Number.NaN;
  const value = Number(cleaned);
  if (!Number.isFinite(value)) return Number.NaN;
  const scale = 10 ** minorDigits(currency);
  const scaled = Math.abs(value) * scale;
  // Half away from zero; the epsilon absorbs binary noise like 2.675 * 100 = 267.49999.
  const rounded = Math.floor(scaled + 0.5 + 1e-9);
  return value < 0 ? -rounded : rounded;
}

/** Formats minor units with Intl, en-IN grouping (1,50,000.00). */
export function formatMoney(minor: number, currency = DEFAULT_CURRENCY): string {
  const digits = minorDigits(currency);
  return new Intl.NumberFormat("en-IN", { style: "currency", currency, minimumFractionDigits: minor % 10 ** digits === 0 ? 0 : digits, maximumFractionDigits: digits }).format(minor / 10 ** digits);
}

/** Sum of lines that are already in minor units. */
export function sumMoney(lines: number[]): number {
  return lines.reduce((total, line) => total + line, 0);
}
