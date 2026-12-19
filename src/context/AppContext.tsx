import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { COUNTRY_MAP, DEFAULT_COUNTRY, detectCountry } from '../data/countries';
import type { Country } from '../data/types';
import { KEYS, lsGet, lsRemove, lsSet } from '../lib/storage';
import { defaultSettings, mergeSettings } from '../lib/settings';
import type { Settings } from '../lib/settings';
import { BRAND } from '../config/brand';
import { getSupabase, supabaseConfigured } from '../lib/supabase';
import { adminSignIn, currentAdmin, loadRemote, saveRemote } from '../lib/remote';
import type { AdminUser } from '../lib/remote';
import { FALLBACK_RATES, fetchLiveRates, isFresh, readCachedRates } from '../lib/rates';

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
  /** 'live' = loaded from Supabase this session, 'cached' = last known copy, 'static' = built-in defaults only */
  settingsSource: 'live' | 'cached' | 'static';
  lastSync: number | null;
  refreshSettings: () => Promise<void>;
  /** Admin only: writes to Supabase. Rejected by Row-Level Security for anyone else. */
  saveSettings: (next: Settings) => Promise<void>;
  supabaseConfigured: boolean;
  admin: AdminUser | null;
  signIn: (email: string, password: string) => Promise<string | null>;
  signOut: () => Promise<void>;
  changePassword: (password: string) => Promise<string | null>;
  /** live market rates (units per USD) before admin overrides */
  liveRates: Record<string, number>;
  ratesSource: 'live' | 'cached' | 'fallback';
  ratesAt: number | null;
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

  // v1 kept a browser-side PIN and admin edits in localStorage. Remove them for good.
  useEffect(() => lsRemove(KEYS.legacySettings), []);

  // settings = built-in defaults <- static /globaldocx-updates.json (optional) <- Supabase (public read)
  const [staticRaw, setStaticRaw] = useState<unknown>(null);
  const [remoteRaw, setRemoteRaw] = useState<Record<string, unknown> | null>(() => lsGet<Record<string, unknown> | null>(KEYS.remoteCache, null));
  const [settingsSource, setSettingsSource] = useState<'live' | 'cached' | 'static'>(() => (lsGet(KEYS.remoteCache, null) ? 'cached' : 'static'));
  const [lastSync, setLastSync] = useState<number | null>(null);
  const settings = useMemo(() => mergeSettings(mergeSettings(defaultSettings(), staticRaw), remoteRaw), [staticRaw, remoteRaw]);

  useEffect(() => {
    let alive = true;
    fetch('/globaldocx-updates.json', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: unknown) => {
        if (alive && j) setStaticRaw(j);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  const applyRemote = useCallback((patch: Record<string, unknown>) => {
    setRemoteRaw(patch);
    setSettingsSource('live');
    setLastSync(Date.now());
    lsSet(KEYS.remoteCache, patch);
  }, []);

  const refreshSettings = useCallback(async () => {
    const client = await getSupabase();
    if (!client) return;
    try {
      applyRemote(await loadRemote(client));
    } catch {
      /* offline or Supabase unreachable: keep what we have */
    }
  }, [applyRemote]);

  const [admin, setAdmin] = useState<AdminUser | null>(null);

  // initial load, realtime subscription, refresh on focus + every 5 minutes, admin session restore
  useEffect(() => {
    if (!supabaseConfigured) return;
    let alive = true;
    let cleanup: (() => void) | undefined;
    getSupabase().then((client) => {
      if (!client || !alive) return;
      void refreshSettings();
      currentAdmin(client).then((a) => alive && setAdmin(a)).catch(() => undefined);
      let timer = 0;
      const soon = () => {
        window.clearTimeout(timer);
        timer = window.setTimeout(() => void refreshSettings(), 400);
      };
      const channel = client
        .channel('gdx-live')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'site_settings' }, soon)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'template_prices' }, soon)
        .subscribe();
      const onVis = () => document.visibilityState === 'visible' && soon();
      document.addEventListener('visibilitychange', onVis);
      const poll = window.setInterval(soon, 5 * 60 * 1000);
      const { data: sub } = client.auth.onAuthStateChange((evt) => {
        if (evt === 'SIGNED_OUT') setAdmin(null);
      });
      cleanup = () => {
        window.clearTimeout(timer);
        window.clearInterval(poll);
        document.removeEventListener('visibilitychange', onVis);
        sub.subscription.unsubscribe();
        void client.removeChannel(channel);
      };
    });
    return () => {
      alive = false;
      cleanup?.();
    };
  }, [refreshSettings]);

  const saveSettings = useCallback(
    async (next: Settings) => {
      const client = await getSupabase();
      if (!client) throw new Error('Supabase is not configured.');
      await saveRemote(client, next);
      await refreshSettings();
    },
    [refreshSettings]
  );

  const signIn = useCallback(async (email: string, password: string) => {
    const client = await getSupabase();
    if (!client) return 'Supabase is not configured for this site.';
    const r = await adminSignIn(client, email, password);
    if (r.admin) setAdmin(r.admin);
    return r.error;
  }, []);

  const signOut = useCallback(async () => {
    const client = await getSupabase();
    await client?.auth.signOut();
    setAdmin(null);
  }, []);

  const changePassword = useCallback(async (password: string) => {
    const client = await getSupabase();
    if (!client) return 'Supabase is not configured for this site.';
    const { error } = await client.auth.updateUser({ password });
    return error ? error.message : null;
  }, []);

  // live exchange rates: 12 h localStorage cache, safe fallback
  const [rateSnap, setRateSnap] = useState(() => readCachedRates());
  const [ratesSource, setRatesSource] = useState<'live' | 'cached' | 'fallback'>(() => (readCachedRates() ? 'cached' : 'fallback'));
  const snapRef = useRef(rateSnap);
  snapRef.current = rateSnap;
  useEffect(() => {
    let alive = true;
    const run = () => {
      if (isFresh(snapRef.current)) return;
      fetchLiveRates()
        .then((s) => {
          if (!alive) return;
          setRateSnap(s);
          setRatesSource('live');
        })
        .catch(() => undefined);
    };
    run();
    const onVis = () => document.visibilityState === 'visible' && run();
    document.addEventListener('visibilitychange', onVis);
    const h = window.setInterval(run, 60 * 60 * 1000);
    return () => {
      alive = false;
      document.removeEventListener('visibilitychange', onVis);
      window.clearInterval(h);
    };
  }, []);
  const liveRates = useMemo(() => ({ ...FALLBACK_RATES, ...(rateSnap?.rates ?? {}) }), [rateSnap]);

  const [unlocked, setUnlocked] = useState<Record<string, UnlockRecord>>(() => lsGet(KEYS.unlocked, {}));
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toastId = useRef(0);
  const [legalTab, setLegalTab] = useState<LegalTab | null>(null);
  const [adminOpen, setAdminOpen] = useState(false);
  const [customLogo, setCustomLogoState] = useState<string | null>(() => lsGet<string | null>(KEYS.logo, null));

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
    else lsRemove(KEYS.logo);
  }, []);

  const baseCountry = COUNTRY_MAP[countryCode] ?? COUNTRY_MAP[DEFAULT_COUNTRY];
  const country = useMemo<Country>(
    () => ({ ...baseCountry, rate: settings.currencyOverrides[baseCountry.currency] ?? liveRates[baseCountry.currency] ?? baseCountry.rate }),
    [baseCountry, settings.currencyOverrides, liveRates]
  );

  const value: Ctx = {
    country,
    setCountry,
    settings,
    settingsSource,
    lastSync,
    refreshSettings,
    saveSettings,
    supabaseConfigured,
    admin,
    signIn,
    signOut,
    changePassword,
    liveRates,
    ratesSource,
    ratesAt: rateSnap?.at ?? null,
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
  };
  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}
