import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { COUNTRY_MAP, DEFAULT_COUNTRY, detectCountry } from '../data/countries';
import type { Country } from '../data/types';
import { KEYS, lsGet, lsRemove, lsSet } from '../lib/storage';
import { defaultSettings, mergeSettings } from '../lib/settings';
import type { Settings } from '../lib/settings';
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
  updateSettings: (fn: (s: Settings) => Settings) => void;
  importSettings: (raw: unknown) => void;
  resetLocalSettings: () => void;
  hasLocalSettings: boolean;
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

  // settings = defaults <- published globaldocx-updates.json <- this browser's admin edits
  const [published, setPublished] = useState<Settings>(() => defaultSettings());
  const [localRaw, setLocalRaw] = useState<unknown>(() => lsGet<unknown>(KEYS.settings, null));
  const settings = useMemo(() => mergeSettings(published, localRaw), [published, localRaw]);

  useEffect(() => {
    let alive = true;
    fetch('/globaldocx-updates.json', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: unknown) => {
        if (alive && j) setPublished(mergeSettings(defaultSettings(), j));
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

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

  const updateSettings = useCallback(
    (fn: (s: Settings) => Settings) => {
      const next = fn(settings);
      setLocalRaw(next);
      lsSet(KEYS.settings, next);
    },
    [settings]
  );

  const importSettings = useCallback(
    (raw: unknown) => {
      const next = mergeSettings(settings, raw);
      setLocalRaw(next);
      lsSet(KEYS.settings, next);
    },
    [settings]
  );

  const resetLocalSettings = useCallback(() => {
    setLocalRaw(null);
    lsRemove(KEYS.settings);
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

  const value: Ctx = {
    country: COUNTRY_MAP[countryCode] ?? COUNTRY_MAP[DEFAULT_COUNTRY],
    setCountry,
    settings,
    updateSettings,
    importSettings,
    resetLocalSettings,
    hasLocalSettings: localRaw !== null,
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
