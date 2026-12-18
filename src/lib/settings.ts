import { PAYPAL_CLIENT_ID, PAYPAL_ME_LINK } from '../config/paypal';

export type TickerTag = 'general' | 'gulf' | 'oil' | 'tax' | 'visa';

export interface TickerItem {
  id: string;
  text: string;
  tag: TickerTag;
}

export interface TemplateOverride {
  free?: boolean;
  priceUSD?: number;
}

export interface Settings {
  paypalClientId: string;
  paypalMeLink: string;
  ticker: TickerItem[];
  /** extra legal note per country code, appended to the built-in note */
  countryNotes: Record<string, string>;
  /** "Rules verified as of" date per country code (YYYY-MM-DD); key "ALL" = default for every country */
  verifiedAsOf: Record<string, string>;
  templateOverrides: Record<string, TemplateOverride>;
  supportEmail: string;
  businessName: string;
}

export const DEFAULT_TICKER: TickerItem[] = [
  { id: 't1', tag: 'general', text: 'Draft, preview and download documents for 50 countries — always have important agreements reviewed by a qualified local lawyer before signing.' },
  { id: 't2', tag: 'gulf', text: 'Gulf: residence-visa, labour and tenancy rules change often — confirm current requirements with the official immigration or labour authority before filing.' },
  { id: 't3', tag: 'gulf', text: 'Gulf: tenancy contracts are registered through official systems (Ejari in Dubai, Tawtheeq in Abu Dhabi, EJAR in Saudi Arabia) — keep your registration certificate.' },
  { id: 't4', tag: 'oil', text: 'Oil & Gas: confirm HSE, local-content and transport-permit requirements with the operator and the regulator before mobilization.' },
  { id: 't5', tag: 'tax', text: 'Stamp duty and notarization rules differ by country and state — see the “Legal notes” panel for your selected country.' },
];

export const defaultSettings = (): Settings => ({
  paypalClientId: PAYPAL_CLIENT_ID,
  paypalMeLink: PAYPAL_ME_LINK,
  ticker: DEFAULT_TICKER.map((t) => ({ ...t })),
  countryNotes: {},
  verifiedAsOf: {},
  templateOverrides: {},
  supportEmail: '',
  businessName: '',
});

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown, d: string) => (typeof v === 'string' ? v : d);

/**
 * Merge untrusted data (Supabase rows / imported JSON) on top of a base, validating every
 * field. Anything that does not match the expected shape is ignored, so a tampered value
 * in the database or a stale local cache can never break rendering.
 */
export function mergeSettings(base: Settings, incoming: unknown): Settings {
  if (!isObj(incoming)) return base;
  const src = isObj(incoming.settings) && !('paypalClientId' in incoming) ? incoming.settings : incoming;
  const out: Settings = { ...base };
  if ('paypalClientId' in src) out.paypalClientId = str(src.paypalClientId, base.paypalClientId).trim();
  if ('paypalMeLink' in src) out.paypalMeLink = str(src.paypalMeLink, base.paypalMeLink).trim();
  if ('supportEmail' in src) out.supportEmail = str(src.supportEmail, base.supportEmail).trim();
  if ('businessName' in src) out.businessName = str(src.businessName, base.businessName).trim();
  if (Array.isArray(src.ticker)) {
    const items: TickerItem[] = [];
    for (const it of src.ticker) {
      if (!isObj(it)) continue;
      const text = str(it.text, '').trim();
      if (!text) continue;
      const tag = (['general', 'gulf', 'oil', 'tax', 'visa'] as const).find((t) => t === it.tag) ?? 'general';
      items.push({ id: str(it.id, `t${items.length + 1}`), text, tag });
    }
    out.ticker = items;
  }
  if (isObj(src.countryNotes)) {
    out.countryNotes = {};
    for (const [k, v] of Object.entries(src.countryNotes)) if (typeof v === 'string' && v.trim()) out.countryNotes[k.toUpperCase()] = v;
  }
  if (isObj(src.verifiedAsOf)) {
    out.verifiedAsOf = {};
    for (const [k, v] of Object.entries(src.verifiedAsOf)) if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)) out.verifiedAsOf[k === 'ALL' ? 'ALL' : k.toUpperCase()] = v;
  }
  if (isObj(src.templateOverrides)) {
    out.templateOverrides = {};
    for (const [k, v] of Object.entries(src.templateOverrides)) {
      if (!isObj(v)) continue;
      const o: TemplateOverride = {};
      if (typeof v.free === 'boolean') o.free = v.free;
      if (typeof v.priceUSD === 'number' && Number.isFinite(v.priceUSD) && v.priceUSD >= 0 && v.priceUSD <= 999) o.priceUSD = Math.round(v.priceUSD * 100) / 100;
      if (o.free !== undefined || o.priceUSD !== undefined) out.templateOverrides[k] = o;
    }
  }
  return out;
}

/** Shape of the public site_settings row as stored in Supabase. */
export interface SettingsRow {
  paypal_client_id: string;
  paypal_me_link: string;
  ticker: unknown;
  country_notes: unknown;
  verified_as_of: unknown;
  support_email: string;
  business_name: string;
}

export function settingsFromRow(row: SettingsRow): Settings {
  return mergeSettings(defaultSettings(), {
    paypalClientId: row.paypal_client_id,
    paypalMeLink: row.paypal_me_link,
    ticker: row.ticker,
    countryNotes: row.country_notes,
    verifiedAsOf: row.verified_as_of,
    supportEmail: row.support_email,
    businessName: row.business_name,
  });
}

/**
 * Legacy shim: read the old static globaldocx-updates.json format into Settings.
 * Used to seed Supabase from the previous publish workflow (one-time import in Admin).
 */
export function settingsFromLegacyJson(raw: unknown): Settings {
  return mergeSettings(defaultSettings(), raw);
}
