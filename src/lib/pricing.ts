import type { Country, TemplateDef } from '../data/types';
import type { Settings } from './settings';
import { decimalsFor, formatMoney } from './format';
import { rateFor } from './rates';

/** USD price after admin overrides. */
export function effectiveUSD(t: Pick<TemplateDef, 'id' | 'priceUSD'>, settings: Settings): number {
  const o = settings.templateOverrides[t.id];
  if (o?.free) return 0;
  if (o && typeof o.priceUSD === 'number') return o.priceUSD;
  return t.priceUSD;
}

export function isFree(t: Pick<TemplateDef, 'id' | 'priceUSD'>, settings: Settings): boolean {
  return effectiveUSD(t, settings) <= 0;
}

/** Round a converted price to a tidy, "shop-like" figure. */
export function niceRound(value: number, currency: string): number {
  if (value <= 0) return 0;
  const dec = decimalsFor(currency);
  let step: number;
  if (dec === 0) step = value >= 100000 ? 1000 : value >= 10000 ? 500 : value >= 1000 ? 50 : value >= 100 ? 10 : 1;
  else if (dec === 3) step = value >= 10 ? 0.5 : 0.01;
  else step = value >= 1000 ? 10 : value >= 100 ? 5 : value >= 10 ? 0.5 : 0.05;
  const r = Math.max(step, Math.round(value / step) * step);
  return Number(r.toFixed(dec));
}

/** Local-currency amount for a USD price using the live (or bundled) exchange rate. */
export function localAmount(usd: number, c: Country): number {
  return niceRound(usd * rateFor(c), c.currency);
}

export function priceText(usd: number, c: Country): string {
  if (usd <= 0) return 'FREE';
  return formatMoney(localAmount(usd, c), c.currency, c.symbol);
}

/**
 * Currencies PayPal can charge for merchants outside the currency's home country.
 * Anything else is charged in USD (the customer's bank converts).
 */
const PAYPAL_CURRENCIES = new Set([
  'AUD', 'CAD', 'CHF', 'CZK', 'DKK', 'EUR', 'GBP', 'HKD', 'HUF', 'ILS', 'JPY', 'MXN', 'NOK', 'NZD', 'PHP', 'PLN', 'SEK', 'SGD', 'THB', 'TWD', 'USD',
]);

export interface PayPalCharge {
  currency: string;
  /** decimal string accepted by PayPal, e.g. "3.00" or "460" */
  value: string;
  /** human text, e.g. "£2.35" */
  label: string;
  /** true when we had to fall back to USD */
  convertedToUsd: boolean;
}

export function paypalCharge(usd: number, c: Country): PayPalCharge {
  if (PAYPAL_CURRENCIES.has(c.currency)) {
    const amt = localAmount(usd, c);
    const dec = decimalsFor(c.currency);
    return { currency: c.currency, value: amt.toFixed(dec), label: formatMoney(amt, c.currency, c.symbol), convertedToUsd: false };
  }
  const v = Math.round(usd * 100) / 100;
  return { currency: 'USD', value: v.toFixed(2), label: formatMoney(v, 'USD', '$'), convertedToUsd: c.currency !== 'USD' };
}

/** Build a PayPal.me URL for an amount. Returns null if the saved value is unusable. */
export function paypalMeUrl(link: string, charge: PayPalCharge): { url: string; hasAmount: boolean } | null {
  const raw = link.trim();
  if (!raw) return null;
  const m = /paypal\.me\/([A-Za-z0-9._-]+)/i.exec(raw) || /paypal\.com\/paypalme\/([A-Za-z0-9._-]+)/i.exec(raw);
  if (m) return { url: `https://www.paypal.com/paypalme/${m[1]}/${charge.value}${charge.currency}`, hasAmount: true };
  if (/^[A-Za-z0-9._-]{3,40}$/.test(raw)) return { url: `https://www.paypal.com/paypalme/${raw}/${charge.value}${charge.currency}`, hasAmount: true };
  if (/^https:\/\//i.test(raw)) return { url: raw, hasAmount: false };
  return null;
}
