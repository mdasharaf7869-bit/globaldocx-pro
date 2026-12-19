/** Safe localStorage wrapper: never throws (private mode, blocked storage, quota). */
export function lsGet<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw == null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function lsSet(key: string, value: unknown): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function lsRemove(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

export const KEYS = {
  country: 'gdx:country',
  /** last settings received from the server (offline fallback only; overwritten on every successful sync) */
  remoteCache: 'gdx:remote-cache',
  /** key used by v1 for browser-side admin edits and PIN: purged on start-up */
  legacySettings: 'gdx:settings',
  rates: 'gdx:rates',
  installDismissed: 'gdx:install-dismissed',
  unlocked: 'gdx:unlocked',
  draft: (id: string) => `gdx:draft:${id}`,
  invoice: 'gdx:invoice',
  logo: 'gdx:logo',
} as const;
