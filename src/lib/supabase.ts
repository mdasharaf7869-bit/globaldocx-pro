import type { SupabaseClient } from '@supabase/supabase-js';

const URL = (import.meta.env.VITE_SUPABASE_URL ?? '').trim().replace(/\/+$/, '');
const KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();

/** Refuse a privileged key: it would hand every visitor full database access. */
function isPrivilegedKey(key: string): boolean {
  if (key.startsWith('sb_secret_')) return true;
  const part = key.split('.')[1];
  if (!part) return false;
  try {
    const json = JSON.parse(atob(part.replace(/-/g, '+').replace(/_/g, '/')));
    return json?.role === 'service_role';
  } catch {
    return false;
  }
}

const privileged = KEY !== '' && isPrivilegedKey(KEY);
if (privileged) console.error('[GlobalDocx] VITE_SUPABASE_ANON_KEY is a secret/service_role key. Use the anon (public) key instead. Supabase is disabled.');

export const supabaseConfigured = /^https?:\/\/[^\s/]+/i.test(URL) && KEY.length > 20 && !privileged;

let clientPromise: Promise<SupabaseClient | null> | null = null;

/** Lazily loads supabase-js (separate chunk). Resolves to null when env vars are missing. */
export function getSupabase(): Promise<SupabaseClient | null> {
  if (!supabaseConfigured) return Promise.resolve(null);
  if (!clientPromise) {
    clientPromise = import('@supabase/supabase-js')
      .then((m) =>
        m.createClient(URL, KEY, {
          auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
          realtime: { params: { eventsPerSecond: 2 } },
        })
      )
      .catch(() => null);
  }
  return clientPromise;
}
