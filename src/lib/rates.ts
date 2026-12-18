import type { Country } from '../data/types';
import { COUNTRIES } from '../data/countries';
import { lsGet, lsSet, lsRemove } from './storage';

/**
 * Live USD exchange rates from open.er-api.com (no API key needed).
 * Cached in localStorage for 12 hours; falls back to the built-in static rates
 * (and the last successful fetch, if any) whenever the API is unreachable.
 */

const RATES_KEY = 'gdx:rates';
const RATES_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

interface CachedRates {
  fetchedAt: number;
  /** currency code (uppercase) -> units per 1 USD */
  rates: Record<string, number>;
}

export interface RateStatus {
  /** true once the live fetch has succeeded at least once in this browser */
  live: boolean;
  fetchedAt: number | null;
}

let lastFetchAt: number | null = null;
let live = false;
const listeners = new Set<(s: RateStatus) => void>();

export function rateStatus(): RateStatus {
  return { live, fetchedAt: lastFetchAt };
}

export function onRatesChanged(fn: (s: RateStatus) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function emit() {
  const s = rateStatus();
  for (const fn of listeners) fn(s);
}

function cached(): CachedRates | null {
  const v = lsGet<CachedRates | null>(RATES_KEY, null);
  return v && typeof v.fetchedAt === 'number' && typeof v.rates === 'object' && v.rates !== null ? v : null;
}

function applyCache(c: CachedRates) {
  lastFetchAt = c.fetchedAt;
  live = Date.now() - c.fetchedAt < RATES_TTL_MS * 4;
  emit();
}

/** Live rate for a country, or its bundled static rate when no live data exists. */
export function rateFor(c: Country): number {
  const v = cached()?.rates[c.currency.toUpperCase()];
  return typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : c.rate;
}

/** Map of currency -> live-or-static rate for every country currency. */
export function currentRates(): Record<string, number> {
  const out: Record<string, number> = {};
  const liveRates = cached()?.rates ?? {};
  for (const c of COUNTRIES) {
    const cur = c.currency.toUpperCase();
    const v = liveRates[cur];
    out[cur] = typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : c.rate;
  }
  return out;
}

/** Kick off a fetch if the cache is stale. Safe to call repeatedly. */
export function refreshRates(force = false): void {
  const c = cached();
  if (c) applyCache(c);
  if (!force && c && Date.now() - c.fetchedAt < RATES_TTL_MS) return;

  void (async () => {
    try {
      const res = await fetch('https://open.er-api.com/v6/latest/USD', { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const j: unknown = await res.json();
      const rates = (j as { rates?: unknown } | null)?.rates;
      if (!rates || typeof rates !== 'object') throw new Error('unexpected payload');
      const clean: Record<string, number> = {};
      for (const [k, v] of Object.entries(rates as Record<string, unknown>)) {
        if (typeof v === 'number' && Number.isFinite(v) && v > 0) clean[k.toUpperCase()] = v;
      }
      if (!clean.USD) throw new Error('no USD rate');
      const entry: CachedRates = { fetchedAt: Date.now(), rates: clean };
      lsSet(RATES_KEY, entry);
      applyCache(entry);
    } catch {
      // keep whatever cache exists; if none, static rates in countries.ts are used
      if (c) applyCache(c);
    }
  })();
}

export function clearRateCache(): void {
  lsRemove(RATES_KEY);
  lastFetchAt = null;
  live = false;
  emit();
}
