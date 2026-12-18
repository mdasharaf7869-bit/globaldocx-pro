import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { COUNTRY_MAP, DEFAULT_COUNTRY, detectCountry } from '../data/countries';
import type { Country, TemplateDef } from '../data/types';
import { KEYS, lsGet, lsSet } from '../lib/storage';
import { defaultSettings, mergeSettings, settingsFromRow } from '../lib/settings';
import type { Settings } from '../lib/settings';
import { supabase, supabaseConfigured } from '../lib/supabase';
import { currentRates, onRatesChanged, rateStatus, refreshRates } from '../lib/rates';
import { BRAND } from '../config/brand';

export type LegalTab = 'disclaimer' | 'privacy' | 'terms';
export interface UnlockRecord {
  at: number;
  ref: string;
}
export interface Toast {
  id: number;
  text: string;
  kind: 'ok' | 'err' | 'info';
}

interface Ctx {
  country: Country;
  setCountry: (code: string) => void;
  settings: Settings;
  /** Admin edits set a transient local view; saving pushes to Supabase and clears it. */
  setLocalSettingsView: (s: Settings | null) => void;
  /** Rate in force for a currency (live if fetched, otherwise the bundled static rate). */
  rates: Record<string, number>;
  rateInfo: { live: boolean; fetchedAt: number | null };
  unlocked: Record<string, UnlockRecord>;
  unlock: (templateId: string, ref: string) => void;
  isUnlocked: (templateId: string) => boolean;
  toast: (text: string, kind?: Toast['kind']) => void;
  toasts: Toast[];
  dismissToast: (id: number) => void;
  legalTab: LegalTab | null;
  openLegal: (t: LegalTab | null) => void;
  adminOpen: boolean;
  setAdminOpen: (v: boolean) => void;
  logoSrc: string;
  customLogo: string | null;
  setCustomLogo: (dataUrl: string | null) => void;
  // ---- admin session (Supabase auth) ----
  supabaseReady: boolean;
  session: Session | null;
  isAdmin: boolean;
  authLoading: boolean;
  signIn: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signOut: () => Promise<void>;
}

const AppCtx = createContext<Ctx | null>(null);

export function useApp(): Ctx {
  const v = useContext(AppCtx);
  if (!v) throw new Error('useApp must be used inside <AppProvider>');
  return v;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [countryCode, setCountryCode] = useState<string>(() => {
    const saved = lsGet<string>(KEYS.country, '');
    return saved && COUNTRY_MAP[saved] ? saved : detectCountry();
  });

  // Server-published settings (Supabase). Falls back to defaults when Supabase is not configured.
  const [remoteBase, setRemoteBase] = useState<Settings>(() => defaultSettings());
  const [dbPrices, setDbPrices] = useState<Record<string, { priceUSD: number; free: boolean }>>({});
  // Transient view while the admin edits unsaved values in the panel (never persisted).
  const [localView, setLocalView] = useState<Settings | null>(null);
  // Database prices are surfaced as template overrides so every existing consumer
  // (cards, checkout, PDF footer, admin table) reads them through `settings` unchanged.
  const remote = useMemo<Settings>(
    () => ({
      ...remoteBase,
      templateOverrides: Object.fromEntries(
        Object.entries(dbPrices).map(([id, v]) => [id, v.free ? { free: true } : { priceUSD: v.priceUSD }])
      ),
    }),
    [remoteBase, dbPrices]
  );
  const settings = useMemo(() => localView ?? remote, [localView, remote]);
  const [rates, setRates] = useState<Record<string, number>>(() => currentRates());
  const [rateInfo, setRateInfo] = useState(rateStatus);

  const [unlocked, setUnlocked] = useState<Record<string, UnlockRecord>>(() => lsGet(KEYS.unlocked, {}));
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toastId = useRef(0);
  const [legalTab, setLegalTab] = useState<LegalTab | null>(null);
  const [adminOpen, setAdminOpen] = useState(false);
  const [customLogo, setCustomLogoState] = useState<string | null>(() => lsGet<string | null>(KEYS.logo, null));

  const [session, setSession] = useState<Session | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authLoading, setAuthLoading] = useState(supabaseConfigured);

  // ---------------- live rates ----------------
  useEffect(() => {
    refreshRates();
    return onRatesChanged((s) => {
      setRates(currentRates());
      setRateInfo(s);
    });
  }, []);

  // ---------------- Supabase: settings, prices, realtime, auth ----------------
  useEffect(() => {
    if (!supabase) return;

    let alive = true;

    const loadPrices = async () => {
      const { data, error } = await supabase.from('template_prices').select('template_id, base_price_usd, is_free');
      if (!alive) return;
      if (error) {
        // RLS keeps this table public-readable; an error here means connectivity issues.
        return;
      }
      const next: Record<string, { priceUSD: number; free: boolean }> = {};
      for (const r of data ?? []) {
        if (typeof r.template_id !== 'string') continue;
        const p = Number(r.base_price_usd);
        next[r.template_id] = { priceUSD: Number.isFinite(p) ? p : 0, free: r.is_free === true };
      }
      setDbPrices(next);
    };

    const loadSettings = async () => {
      const { data, error } = await supabase.from('site_settings').select('*').eq('id', 'global').maybeSingle();
      if (!alive) return;
      if (error || !data) return;
      setRemote(settingsFromRow(data as never));
    };

    void loadPrices();
    void loadSettings();

    // Realtime: admin edits appear for every visitor within seconds, no redeploy.
    const chPrices = supabase
      .channel('gdx-prices')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'template_prices' }, () => void loadPrices())
      .subscribe();
    const chSettings = supabase
      .channel('gdx-settings')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'site_settings' }, () => void loadSettings())
      .subscribe();

    // ---------------- auth ----------------
    const initAuth = async () => {
      const { data } = await supabase.auth.getSession();
      if (!alive) return;
      setSession(data.session ?? null);
      setAuthLoading(false);
    };
    void initAuth();

    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      if (!s) setIsAdmin(false);
    });

    // The admin flag comes from the server: is_admin() is a SECURITY DEFINER function
    // that checks the allowlist table against the signed-in user's email.
    void (async () => {
      const { data, error } = await supabase.rpc('is_admin');
      if (!alive) return;
      setIsAdmin(!error && data === true);
    })();

    return () => {
      alive = false;
      void supabase.removeChannel(chPrices);
      void supabase.removeChannel(chSettings);
      sub.subscription.unsubscribe();
    };
  }, []);

  const setCountry = useCallback((code: string) => {
    if (!COUNTRY_MAP[code]) return;
    setCountryCode(code);
    lsSet(KEYS.country, code);
  }, []);

  const unlock = useCallback((templateId: string, ref: string) => {
    setUnlocked((prev) => {
      const next = { ...prev, [templateId]: { at: Date.now(), ref } };
      lsSet(KEYS.unlocked, next);
      return next;
    });
  }, []);

  const toast = useCallback((text: string, kind: Toast['kind'] = 'ok') => {
    const id = ++toastId.current;
    setToasts((t) => [...t.slice(-3), { id, text, kind }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200);
  }, []);
  const dismissToast = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  const setCustomLogo = useCallback((dataUrl: string | null) => {
    setCustomLogoState(dataUrl);
    if (dataUrl) lsSet(KEYS.logo, dataUrl);
    else lsSet(KEYS.logo, null);
  }, []);

  const signIn = useCallback(
    async (email: string, password: string) => {
      if (!supabase) return { ok: false, error: 'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.' };
      const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) return { ok: false, error: error.message };
      // Confirm admin status server-side immediately after sign-in.
      const { data: okFlag, error: rpcErr } = await supabase.rpc('is_admin');
      const admin = !rpcErr && okFlag === true;
      setIsAdmin(admin);
      setSession(data.session ?? null);
      if (!admin) return { ok: false, error: 'This account is not the site admin.' };
      return { ok: true };
    },
    []
  );

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setSession(null);
    setIsAdmin(false);
    setLocalView(null);
  }, []);

  const value: Ctx = {
    country: COUNTRY_MAP[countryCode] ?? COUNTRY_MAP[DEFAULT_COUNTRY],
    setCountry,
    settings,
    setLocalSettingsView: setLocalView,
    rates,
    rateInfo,
    unlocked,
    unlock,
    isUnlocked: (id) => !!unlocked[id],
    toast,
    toasts,
    dismissToast,
    legalTab,
    openLegal: setLegalTab,
    adminOpen,
    setAdminOpen,
    logoSrc: customLogo ?? BRAND.logoSrc,
    customLogo,
    setCustomLogo,
    supabaseReady: supabaseConfigured,
    session,
    isAdmin,
    authLoading,
    signIn,
    signOut,
  };
  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}
