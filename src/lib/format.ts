import type { Country } from '../data/types';

export const BLANK = '________';

const DATE_FMT = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
const NUM_FMT = new Intl.NumberFormat('en-US', { maximumFractionDigits: 6 });

/** Accepts YYYY-MM-DD (from <input type="date">) or a Date. */
export function formatLongDate(v: string | Date): string {
  if (v instanceof Date) return DATE_FMT.format(v);
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v.trim());
  if (!m) return v;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  if (Number.isNaN(d.getTime())) return v;
  return DATE_FMT.format(d);
}

export function formatNumberValue(v: string): string {
  const t = v.trim();
  if (!/^-?\d+(\.\d+)?$/.test(t)) return v;
  return NUM_FMT.format(Number(t));
}

/** Currencies that are normally shown with 0 / 3 decimals. */
const ZERO_DEC = new Set(['JPY', 'KRW', 'VND', 'IDR', 'CLP', 'COP', 'ARS', 'TWD']);
const THREE_DEC = new Set(['KWD', 'OMR', 'BHD']);

export function decimalsFor(currency: string): number {
  if (ZERO_DEC.has(currency)) return 0;
  if (THREE_DEC.has(currency)) return 3;
  return 2;
}

export function formatMoney(amount: number, currency: string, symbol?: string, opts?: { compact?: boolean }): string {
  const dec = decimalsFor(currency);
  let s: string;
  try {
    s = new Intl.NumberFormat('en-US', {
      minimumFractionDigits: opts?.compact && Number.isInteger(amount) ? 0 : dec,
      maximumFractionDigits: dec,
    }).format(amount);
  } catch {
    s = amount.toFixed(dec);
  }
  const sym = symbol ?? currency;
  // Alphabetic symbols (AED, CHF, kr, KSh...) read better with a space.
  return /^[A-Za-z]+$/.test(sym) ? `${sym} ${s}` : `${sym}${s}`;
}

export function countryMoney(amount: number, c: Country): string {
  return formatMoney(amount, c.currency, c.symbol);
}

export function todayISO(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function uid(prefix = 'x'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-4)}`;
}

export function slugFile(s: string): string {
  return (
    s
      .normalize('NFKD')
      .replace(/[^\p{L}\p{N}\s_-]/gu, '')
      .trim()
      .replace(/\s+/g, '-')
      .slice(0, 60) || 'document'
  );
}
