import type { SupabaseClient } from '@supabase/supabase-js';
import { ALL_TEMPLATES } from '../data';
import { effectiveUSD } from './pricing';
import type { Settings } from './settings';

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

interface SettingRow { key: string; value: unknown }
interface PriceRow { template_id: string; price_usd: number | string | null; is_free: boolean | null }

/** Turn server rows into an object that mergeSettings() understands. Only keys that exist on the server are included. */
export function rowsToPatch(settingRows: SettingRow[], priceRows: PriceRow[]): Record<string, unknown> {
  const patch: Record<string, unknown> = {};
  for (const r of settingRows) {
    const v = r.value;
    if (r.key === 'paypal' && isObj(v)) {
      patch.paypalClientId = v.clientId ?? '';
      patch.paypalMeLink = v.meLink ?? '';
    } else if (r.key === 'branding' && isObj(v)) {
      patch.businessName = v.businessName ?? '';
      patch.supportEmail = v.supportEmail ?? '';
    } else if (r.key === 'ticker' && isObj(v) && Array.isArray(v.items)) patch.ticker = v.items;
    else if (r.key === 'country_notes' && isObj(v)) patch.countryNotes = v;
    else if (r.key === 'verified_as_of' && isObj(v)) patch.verifiedAsOf = v;
    else if (r.key === 'currency_overrides' && isObj(v)) patch.currencyOverrides = v;
  }
  if (priceRows.length) {
    const o: Record<string, { free?: boolean; priceUSD?: number }> = {};
    for (const p of priceRows) {
      const n = p.price_usd == null ? NaN : Number(p.price_usd);
      o[p.template_id] = p.is_free ? { free: true } : Number.isFinite(n) ? { free: false, priceUSD: n } : {};
    }
    patch.templateOverrides = o;
  }
  return patch;
}

export async function loadRemote(client: SupabaseClient): Promise<Record<string, unknown>> {
  const [s, p] = await Promise.all([
    client.from('site_settings').select('key,value'),
    client.from('template_prices').select('template_id,price_usd,is_free'),
  ]);
  if (s.error) throw new Error(s.error.message);
  if (p.error) throw new Error(p.error.message);
  return rowsToPatch((s.data ?? []) as SettingRow[], (p.data ?? []) as PriceRow[]);
}

/** Write every setting and every template price. Row-Level Security rejects this unless the user is an admin. */
export async function saveRemote(client: SupabaseClient, s: Settings): Promise<void> {
  const settingRows = [
    { key: 'paypal', value: { clientId: s.paypalClientId, meLink: s.paypalMeLink } },
    { key: 'branding', value: { businessName: s.businessName, supportEmail: s.supportEmail } },
    { key: 'ticker', value: { items: s.ticker } },
    { key: 'country_notes', value: s.countryNotes },
    { key: 'verified_as_of', value: s.verifiedAsOf },
    { key: 'currency_overrides', value: s.currencyOverrides },
  ];
  const a = await client.from('site_settings').upsert(settingRows, { onConflict: 'key' });
  if (a.error) throw new Error(a.error.message);
  const priceRows = ALL_TEMPLATES.map((t) => {
    const usd = effectiveUSD(t, s);
    return { template_id: t.id, price_usd: usd, is_free: usd <= 0 };
  });
  const b = await client.from('template_prices').upsert(priceRows, { onConflict: 'template_id' });
  if (b.error) throw new Error(b.error.message);
}

/* ------------------------------------------------------------------ admin auth */
export interface AdminUser { email: string }

/** True only when the signed-in user is listed in public.admin_users (checked on the server). */
export async function currentAdmin(client: SupabaseClient): Promise<AdminUser | null> {
  const { data } = await client.auth.getSession();
  if (!data.session) return null;
  const { data: ok, error } = await client.rpc('is_admin');
  if (error || ok !== true) return null;
  return { email: data.session.user.email ?? '' };
}

export async function adminSignIn(client: SupabaseClient, email: string, password: string): Promise<{ admin: AdminUser | null; error: string | null }> {
  const { error } = await client.auth.signInWithPassword({ email: email.trim(), password });
  if (error) return { admin: null, error: /invalid login/i.test(error.message) ? 'Incorrect email or password.' : error.message };
  const admin = await currentAdmin(client);
  if (!admin) {
    await client.auth.signOut();
    return { admin: null, error: 'This account is not an administrator of this site.' };
  }
  return { admin, error: null };
}
