import { COUNTRIES } from '../data/countries';
import { KEYS, lsGet, lsSet } from './storage';

export const RATES_URL = 'https://open.er-api.com/v6/latest/USD';
export const RATES_TTL_MS = 12 * 60 * 60 * 1000;

/** Safe fallback: the indicative rates stored in countries.ts. */
export const FALLBACK_RATES: Record<string, number> = Object.fromEntries(COUNTRIES.map((c) => [c.currency, c.rate]));

export interface RatesSnapshot {
  rates: Record<string, number>;
  /** when the provider says the data was produced (ms) or when we fetched it */
  at: number;
}

/** Keep only currencies we sell in; reject nonsense (non-numbers, <= 0, or >5x away from the fallback). */
export function sanitizeRates(raw: unknown): Record<string, number> | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const out: Record<string, number> = {};
  for (const [cur, fb] of Object.entries(FALLBACK_RATES)) {
    const v = (raw as Record<string, unknown>)[cur];
    if (typeof v === 'number' && Number.isFinite(v) && v > 0 && v >= fb / 5 && v <= fb * 5) out[cur] = v;
  }
  return Object.keys(out).length >= 5 ? out : null;
}

export function readCachedRates(): RatesSnapshot | null {
  const c = lsGet<{ rates?: unknown; at?: unknown } | null>(KEYS.rates, null);
  const rates = c ? sanitizeRates(c.rates) : null;
  return rates && typeof c?.at === 'number' ? { rates, at: c.at } : null;
}

export const isFresh = (s: RatesSnapshot | null, now = Date.now()) => !!s && now - s.at < RATES_TTL_MS && s.at <= now + 60_000;

export async function fetchLiveRates(): Promise<RatesSnapshot> {
  const ctrl = new AbortController();
  const timer = window.setTimeout(() => ctrl.abort(), 8000);
  try {
    const res = await fetch(RATES_URL, { signal: ctrl.signal, cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const j = (await res.json()) as { result?: string; rates?: unknown };
    const rates = j.result === 'success' ? sanitizeRates(j.rates) : null;
    if (!rates) throw new Error('Unexpected rates response');
    const snap = { rates, at: Date.now() };
    lsSet(KEYS.rates, snap);
    return snap;
  } finally {
    window.clearTimeout(timer);
  }
}
