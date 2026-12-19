import { useEffect, useState } from 'react';
import { BRAND } from '../config/brand';
import { useApp } from '../context/AppContext';
import { bannerDismissed, dismissBanner, isIOS, useInstall } from '../lib/install';
import Modal from './Modal';
import { IconDownload } from './Icons';

function HowTo({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ios = isIOS();
  return (
    <Modal open={open} onClose={onClose} title={`Install ${BRAND.name}`} size="sm">
      {ios ? (
        <ol className="space-y-3 text-sm text-slate-700">
          <li className="flex gap-3"><b className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand text-white">1</b><span>Tap the <strong>Share</strong> button <span aria-hidden>⬆️</span> in Safari’s toolbar (bottom of the screen on iPhone, top on iPad).</span></li>
          <li className="flex gap-3"><b className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand text-white">2</b><span>Scroll down and tap <strong>Add to Home Screen</strong>.</span></li>
          <li className="flex gap-3"><b className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand text-white">3</b><span>Tap <strong>Add</strong>. GlobalDocx opens full-screen from your home screen.</span></li>
        </ol>
      ) : (
        <ol className="space-y-3 text-sm text-slate-700">
          <li className="flex gap-3"><b className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand text-white">1</b><span>Open your browser menu (<strong>⋮</strong> or <strong>≡</strong>).</span></li>
          <li className="flex gap-3"><b className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand text-white">2</b><span>Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.</span></li>
          <li className="flex gap-3"><b className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand text-white">3</b><span>Confirm. GlobalDocx opens full-screen from your home screen.</span></li>
        </ol>
      )}
    </Modal>
  );
}

/** Header button. Hidden once the app is installed or when the browser cannot install. */
export function InstallButton() {
  const { mode, install } = useInstall();
  const [help, setHelp] = useState(false);
  if (mode === 'none') return null;
  return (
    <>
      <button
        type="button"
        onClick={() => (mode === 'native' ? void install() : setHelp(true))}
        className="flex h-11 min-w-[44px] items-center justify-center gap-1.5 rounded-xl border border-emerald-400/50 bg-emerald-500/10 px-3 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-400/20"
        aria-label="Install GlobalDocx Pro app"
      >
        <IconDownload width={18} height={18} />
        <span className="hidden sm:inline">Install App</span>
      </button>
      <HowTo open={help} onClose={() => setHelp(false)} />
    </>
  );
}

/** Dismissible bottom banner (shown after a few seconds, then not again for 14 days). */
export function InstallBanner() {
  const { mode, install } = useInstall();
  const { logoSrc } = useApp();
  const [show, setShow] = useState(false);
  const [help, setHelp] = useState(false);
  useEffect(() => {
    if (mode === 'none' || bannerDismissed()) return;
    const t = window.setTimeout(() => setShow(true), 8000);
    return () => window.clearTimeout(t);
  }, [mode]);
  if (!show || mode === 'none') return null;
  const hide = () => {
    dismissBanner();
    setShow(false);
  };
  return (
    <>
      <div role="region" aria-label="Install app" className="fixed inset-x-0 bottom-0 z-[60] px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto flex max-w-xl items-center gap-3 rounded-2xl border border-white/10 bg-navy p-3 text-white shadow-2xl">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white p-1"><img src={logoSrc} alt="" className="h-full w-full object-contain" /></span>
          <p className="min-w-0 flex-1 text-sm leading-snug"><span className="block font-bold">Install GlobalDocx Pro</span><span className="block text-xs text-slate-300">Works offline, opens full-screen.</span></p>
          <button type="button" className="btn-primary !min-h-[44px] !px-4" onClick={() => { if (mode === 'native') { void install(); hide(); } else setHelp(true); }}>Install</button>
          <button type="button" onClick={hide} aria-label="Not now" className="grid h-11 w-9 shrink-0 place-items-center rounded-lg text-lg text-slate-300 hover:bg-white/10">✕</button>
        </div>
      </div>
      <HowTo open={help} onClose={() => { setHelp(false); hide(); }} />
    </>
  );
}
