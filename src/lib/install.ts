import { useEffect, useState } from 'react';
import { KEYS, lsGet, lsSet } from './storage';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let deferred: BeforeInstallPromptEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

/** Call once, before React renders, so an early `beforeinstallprompt` is not missed. */
export function initInstall(): void {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e as BeforeInstallPromptEvent;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    installed = true;
    notify();
  });
}

export function isStandalone(): boolean {
  try {
    return window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
  } catch {
    return false;
  }
}

export function isIOS(): boolean {
  const ua = navigator.userAgent;
  return /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
}

const isTouch = () => {
  try {
    return window.matchMedia('(pointer: coarse)').matches;
  } catch {
    return false;
  }
};

/** native = one-tap browser prompt, ios = Share > Add to Home Screen, manual = browser menu, none = hide the button */
export type InstallMode = 'native' | 'ios' | 'manual' | 'none';

export function useInstall(): { mode: InstallMode; install: () => Promise<void> } {
  const [, force] = useState(0);
  useEffect(() => {
    const l = () => force((n) => n + 1);
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);
  let mode: InstallMode = 'none';
  if (!installed && !isStandalone()) {
    if (deferred) mode = 'native';
    else if (isIOS()) mode = 'ios';
    else if (isTouch()) mode = 'manual';
  }
  const install = async () => {
    if (!deferred) return;
    const ev = deferred;
    deferred = null;
    notify();
    await ev.prompt();
    try {
      await ev.userChoice;
    } catch {
      /* ignore */
    }
  };
  return { mode, install };
}

const DAY = 24 * 60 * 60 * 1000;
export const bannerDismissed = (): boolean => Date.now() - lsGet<number>(KEYS.installDismissed, 0) < 14 * DAY;
export const dismissBanner = (): void => void lsSet(KEYS.installDismissed, Date.now());
