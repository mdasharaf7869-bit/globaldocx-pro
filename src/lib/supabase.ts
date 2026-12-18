import { createClient } from '@supabase/supabase-js';

const url = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();

/**
 * When Supabase is not configured the app still runs: settings come from the
 * built-in defaults and the static catalog, admin login is unavailable, and
 * country rates fall back to the bundled table / the live API fetch.
 */
export const supabaseConfigured = Boolean(url && anonKey);

export const supabase = supabaseConfigured ? createClient(url, anonKey) : null;
