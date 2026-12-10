/**
 * India-first display and input helpers for Business: rupees, phone numbers, dates and
 * the financial year. Pure functions; every Business screen formats through these.
 */
import type { Day } from "./dates";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;

/** Paise → "₹1,25,000" (paise shown only when not whole rupees: "₹1,250.50"). */
export function formatINR(paise: number): string {
  const whole = paise % 100 === 0;
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 }).format(paise / 100);
}

/** "2026-12-09" → "09 Dec 2026". Bad input → "". */
export function formatDate(day: Day | undefined | null): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day ?? "");
  if (!m) return "";
  const month = MONTHS[Number(m[2]) - 1];
  return month ? `${m[3]} ${month} ${m[1]}` : "";
}

/* ---------- Phone numbers (E.164, +91 by default) ---------- */

export type PhoneResult = { ok: true; e164: string } | { ok: false; error: string };

/**
 * Normalises a typed phone number to E.164. Numbers without a country code are Indian:
 * a 10-digit mobile starting 6–9 (leading 0 or 91 allowed). Numbers written with "+" or
 * "00" keep their own country code (8–15 digits).
 */
export function normalizePhoneE164(input: string, defaultCountry = "+91"): PhoneResult {
  const raw = input.trim();
  if (!raw) return { ok: false, error: "Enter a phone number." };
  if (/[^\d\s()+.-]/.test(raw)) return { ok: false, error: "Use digits only, with an optional + and country code." };
  const international = raw.startsWith("+") || raw.startsWith("00");
  let digits = raw.replace(/\D/g, "");
  if (international) {
    if (raw.startsWith("00")) digits = digits.slice(2);
    if (digits.startsWith("91")) return indian(digits.slice(2));
    if (digits.length < 8 || digits.length > 15) return { ok: false, error: "That number looks too short or too long." };
    return { ok: true, e164: `+${digits}` };
  }
  if (defaultCountry !== "+91") {
    const cc = defaultCountry.replace(/\D/g, "");
    return digits.length >= 6 ? { ok: true, e164: `+${cc}${digits.replace(/^0+/, "")}` } : { ok: false, error: "That number looks too short." };
  }
  if (digits.length === 12 && digits.startsWith("91")) return indian(digits.slice(2));
  if (digits.length === 11 && digits.startsWith("0")) return indian(digits.slice(1));
  return indian(digits);
}

function indian(ten: string): PhoneResult {
  if (ten.length !== 10) return { ok: false, error: "Indian mobile numbers have 10 digits." };
  if (!/^[6-9]/.test(ten)) return { ok: false, error: "Indian mobile numbers start with 6, 7, 8 or 9." };
  return { ok: true, e164: `+91${ten}` };
}

/** "+919847055501" → "+91 98470 55501"; other countries are shown as stored. */
export function formatPhone(e164: string): string {
  const m = /^\+91(\d{5})(\d{5})$/.exec(e164);
  return m ? `+91 ${m[1]} ${m[2]}` : e164;
}

/** Click-to-chat link the photographer taps to send. It never sends anything by itself. */
export function whatsappLink(e164: string, message: string): string {
  const number = e164.replace(/\D/g, "");
  return `https://wa.me/${number}${message ? `?text=${encodeURIComponent(message)}` : ""}`;
}

export function telLink(e164: string): string {
  return `tel:${e164}`;
}

/** Short relative time for activity lines: "Just now", "5m ago", "2h ago", "3d ago", then the date. */
export function timeAgo(at: number, now: number): string {
  const mins = Math.floor((now - at) / 60_000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return formatDate(new Date(at).toISOString().slice(0, 10));
}

/* ---------- Email ---------- */

export function normalizeEmail(email: string): string {
  return email.trim().toLocaleLowerCase();
}

export function isEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

/* ---------- Financial year (April–March by default) ---------- */

export type FinancialYear = { label: string; start: Day; end: Day };

/** The financial year containing `day`; `startMonth` is 1–12 (4 = April). */
export function financialYear(day: Day, startMonth = 4): FinancialYear {
  const year = Number(day.slice(0, 4));
  const month = Number(day.slice(5, 7));
  const first = month >= startMonth ? year : year - 1;
  const pad = (n: number) => String(n).padStart(2, "0");
  const start = `${first}-${pad(startMonth)}-01`;
  const endYear = startMonth === 1 ? first : first + 1;
  const endMonth = startMonth === 1 ? 12 : startMonth - 1;
  const lastDay = new Date(Date.UTC(endYear, endMonth, 0)).getUTCDate();
  const end = `${endYear}-${pad(endMonth)}-${pad(lastDay)}`;
  const label = startMonth === 1 ? String(first) : `${first}-${String(first + 1).slice(2)}`;
  return { label, start, end };
}
