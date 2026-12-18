import { useEffect, useMemo, useRef, useState } from 'react';
import { ALL_TEMPLATES } from '../data';
import { CATEGORIES } from '../data/categories';
import { COUNTRIES } from '../data/countries';
import { useApp } from '../context/AppContext';
import { DEFAULT_PIN, exportSettingsJson } from '../lib/settings';
import type { TickerItem, TickerTag } from '../lib/settings';
import { effectiveUSD } from '../lib/pricing';
import { readLogo } from '../lib/image';
import { uid } from '../lib/format';
import Modal from './Modal';
import { IconCheck, IconDownload, IconTrash, IconUpload } from './Icons';

type Tab = 'payments' | 'ticker' | 'countries' | 'pricing' | 'branding' | 'security' | 'publish';
const TABS: { id: Tab; label: string }[] = [
  { id: 'payments', label: '💳 PayPal' },
  { id: 'ticker', label: '📢 Ticker' },
  { id: 'countries', label: '🌍 Country notes' },
  { id: 'pricing', label: '🏷️ Pricing' },
  { id: 'branding', label: '🎨 Branding' },
  { id: 'security', label: '🔐 PIN' },
  { id: 'publish', label: '📤 Publish' },
];

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export default function AdminModal() {
  const { adminOpen, setAdminOpen, settings, importSettings, resetLocalSettings, hasLocalSettings, toast, customLogo, setCustomLogo } = useApp();
  const [unlocked, setUnlocked] = useState(false);
  const [pin, setPin] = useState('');
  const [fails, setFails] = useState(0);
  const [lockedUntil, setLockedUntil] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [tab, setTab] = useState<Tab>('payments');

  useEffect(() => {
    if (!adminOpen) {
      setUnlocked(false);
      setPin('');
    }
  }, [adminOpen]);
  useEffect(() => {
    if (lockedUntil <= Date.now()) return;
    const h = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(h);
  }, [lockedUntil]);

  const remaining = Math.max(0, Math.ceil((lockedUntil - now) / 1000));

  const tryPin = (e: React.FormEvent) => {
    e.preventDefault();
    if (remaining > 0) return;
    if (pin === settings.pin) {
      setUnlocked(true);
      setFails(0);
      setPin('');
      return;
    }
    const f = fails + 1;
    setFails(f);
    setPin('');
    if (f >= 5) {
      setLockedUntil(Date.now() + 30000);
      setNow(Date.now());
      setFails(0);
    }
  };

  if (!adminOpen) return null;

  return (
    <Modal open onClose={() => setAdminOpen(false)} title={unlocked ? 'Admin quick-update panel' : 'Admin access'} size={unlocked ? 'xl' : 'sm'}>
      {!unlocked ? (
        <form onSubmit={tryPin} className="space-y-4">
          <p className="text-sm text-slate-600">Enter your 4-digit admin PIN.</p>
          <input
            autoFocus
            type="password"
            inputMode="numeric"
            pattern="\d{4}"
            maxLength={4}
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
            className="input text-center text-2xl tracking-[0.6em]"
            aria-label="Admin PIN"
            placeholder="••••"
            autoComplete="off"
          />
          {fails > 0 && remaining === 0 && <p className="text-sm font-medium text-red-600">Incorrect PIN. {5 - fails} attempt{5 - fails === 1 ? '' : 's'} left.</p>}
          {remaining > 0 && <p className="text-sm font-medium text-red-600">Too many attempts. Try again in {remaining}s.</p>}
          <button type="submit" disabled={pin.length !== 4 || remaining > 0} className="btn-dark w-full">
            Unlock
          </button>
        </form>
      ) : (
        <div>
          {settings.pin === DEFAULT_PIN && (
            <p className="mb-4 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
              You are still using the default PIN (1234). Change it in the <button type="button" className="font-semibold underline" onClick={() => setTab('security')}>PIN</button> tab.
            </p>
          )}
          <div role="tablist" className="scrollbar-none mb-4 flex gap-2 overflow-x-auto pb-1">
            {TABS.map((t) => (
              <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-semibold transition ${tab === t.id ? 'border-brand bg-brand text-white' : 'border-slate-200 bg-white text-slate-700 hover:border-brand/50'}`}>
                {t.label}
              </button>
            ))}
          </div>
          {tab === 'payments' && <PaymentsTab />}
          {tab === 'ticker' && <TickerTab />}
          {tab === 'countries' && <CountriesTab />}
          {tab === 'pricing' && <PricingTab />}
          {tab === 'branding' && <BrandingTab customLogo={customLogo} setCustomLogo={setCustomLogo} />}
          {tab === 'security' && <SecurityTab />}
          {tab === 'publish' && (
            <PublishTab
              onExport={() => {
                download('globaldocx-updates.json', exportSettingsJson(settings));
                toast('Exported globaldocx-updates.json');
              }}
              onImport={(raw) => {
                importSettings(raw);
                toast('Settings imported.');
              }}
              hasLocal={hasLocalSettings}
              onReset={() => {
                resetLocalSettings();
                toast('Local changes cleared. Showing published settings.', 'info');
              }}
            />
          )}
        </div>
      )}
    </Modal>
  );
}

/* ---------------------------------------------------------------- PayPal */
function PaymentsTab() {
  const { settings, updateSettings, toast } = useApp();
  const [id, setId] = useState(settings.paypalClientId);
  const [me, setMe] = useState(settings.paypalMeLink);
  const save = () => {
    const cid = id.trim();
    const link = me.trim();
    if (cid && !/^[A-Za-z0-9_-]{20,}$/.test(cid)) return toast('That does not look like a PayPal Client ID (it is a long string of letters and numbers).', 'err');
    if (link && !/^(https:\/\/)?(www\.)?(paypal\.me\/|paypal\.com\/)[^\s]+$/i.test(link) && !/^[A-Za-z0-9._-]{3,40}$/.test(link)) return toast('Use a link like https://paypal.me/YourName', 'err');
    updateSettings((s) => ({ ...s, paypalClientId: cid, paypalMeLink: link }));
    toast('PayPal settings saved.');
  };
  return (
    <div className="max-w-2xl space-y-4">
      <div>
        <label className="label" htmlFor="pp-id">Live PayPal Client ID</label>
        <input id="pp-id" className="input font-mono text-xs" value={id} onChange={(e) => setId(e.target.value)} placeholder="AbCd1234… (Live app, not Sandbox)" autoComplete="off" spellCheck={false} />
        <p className="mt-1 text-xs text-slate-500">Enables PayPal Smart Buttons (PayPal + cards). Find it in developer.paypal.com → Apps &amp; Credentials → Live.</p>
      </div>
      <div>
        <label className="label" htmlFor="pp-me">PayPal.me / payment link</label>
        <input id="pp-me" className="input" value={me} onChange={(e) => setMe(e.target.value)} placeholder="https://paypal.me/YourName" autoComplete="off" spellCheck={false} />
        <p className="mt-1 text-xs text-slate-500">Fallback that works worldwide. The amount and currency are added to the link automatically. Payments through this link are confirmed by the customer (PayPal cannot report them back to a static site), so check your PayPal activity.</p>
      </div>
      <button type="button" onClick={save} className="btn-primary"><IconCheck width={16} height={16} /> Save PayPal settings</button>
    </div>
  );
}

/* ---------------------------------------------------------------- Ticker */
function TickerTab() {
  const { settings, updateSettings } = useApp();
  const items = settings.ticker;
  const set = (fn: (t: TickerItem[]) => TickerItem[]) => updateSettings((s) => ({ ...s, ticker: fn(s.ticker) }));
  const tags: TickerTag[] = ['general', 'gulf', 'oil', 'tax', 'visa'];
  const [text, setText] = useState('');
  const [tag, setTag] = useState<TickerTag>('general');
  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-600">Items scroll in the bar at the top of the site. “Gulf” and “Visa” items also appear on the Gulf Hub notice board.</p>
      <ul className="space-y-2">
        {items.map((it, i) => (
          <li key={it.id} className="flex flex-col gap-2 rounded-lg border border-slate-200 p-3 sm:flex-row sm:items-start">
            <select className="input sm:w-32" value={it.tag} onChange={(e) => set((t) => t.map((x) => (x.id === it.id ? { ...x, tag: e.target.value as TickerTag } : x)))} aria-label="Tag">
              {tags.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            <textarea className="input flex-1" rows={2} value={it.text} onChange={(e) => set((t) => t.map((x) => (x.id === it.id ? { ...x, text: e.target.value } : x)))} aria-label="Ticker text" />
            <div className="flex gap-1">
              <button type="button" className="btn-ghost !px-2.5 !py-2" disabled={i === 0} onClick={() => set((t) => { const a = [...t]; [a[i - 1], a[i]] = [a[i], a[i - 1]]; return a; })} aria-label="Move up">↑</button>
              <button type="button" className="btn-ghost !px-2.5 !py-2" disabled={i === items.length - 1} onClick={() => set((t) => { const a = [...t]; [a[i + 1], a[i]] = [a[i], a[i + 1]]; return a; })} aria-label="Move down">↓</button>
              <button type="button" className="btn-danger !px-2.5 !py-2" onClick={() => set((t) => t.filter((x) => x.id !== it.id))} aria-label="Delete item"><IconTrash width={16} height={16} /></button>
            </div>
          </li>
        ))}
        {items.length === 0 && <li className="text-sm text-slate-500">No items. The ticker bar is hidden.</li>}
      </ul>
      <div className="rounded-lg bg-slate-50 p-3">
        <p className="label">Add an update</p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <select className="input sm:w-32" value={tag} onChange={(e) => setTag(e.target.value as TickerTag)} aria-label="New item tag">
            {tags.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <input className="input flex-1" value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. New residence-visa fee rules from 1 January — verify with the official portal." />
          <button type="button" className="btn-primary" disabled={!text.trim()} onClick={() => { set((t) => [...t, { id: uid('t'), text: text.trim(), tag }]); setText(''); }}>Add</button>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- Country notes */
function CountriesTab() {
  const { settings, updateSettings, toast } = useApp();
  const [code, setCode] = useState('AE');
  const c = COUNTRIES.find((x) => x.code === code) ?? COUNTRIES[0];
  const note = settings.countryNotes[code] ?? '';
  const date = settings.verifiedAsOf[code] ?? '';
  return (
    <div className="max-w-3xl space-y-4">
      <div>
        <label className="label" htmlFor="cn-c">Country</label>
        <select id="cn-c" className="input" value={code} onChange={(e) => setCode(e.target.value)}>
          {COUNTRIES.map((x) => <option key={x.code} value={x.code}>{x.flag} {x.name}{settings.countryNotes[x.code] || settings.verifiedAsOf[x.code] ? ' •' : ''}</option>)}
        </select>
      </div>
      <div className="rounded-lg bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">
        <strong>Built-in note:</strong> {c.stampNote}
      </div>
      <div>
        <label className="label" htmlFor="cn-n">Extra legal note for {c.name} (shown in the guide panel and legal pages)</label>
        <textarea id="cn-n" className="input" rows={4} value={note} onChange={(e) => updateSettings((s) => ({ ...s, countryNotes: { ...s.countryNotes, [code]: e.target.value } }))} placeholder="e.g. From 1 March, tenancy contracts must be registered within 30 days." />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="cn-d">“Rules verified as of” date for {c.name}</label>
          <input id="cn-d" type="date" className="input" value={date} onChange={(e) => updateSettings((s) => ({ ...s, verifiedAsOf: { ...s.verifiedAsOf, [code]: e.target.value } }))} />
        </div>
        <div>
          <label className="label" htmlFor="cn-all">Default date for all countries</label>
          <input id="cn-all" type="date" className="input" value={settings.verifiedAsOf.ALL ?? ''} onChange={(e) => updateSettings((s) => ({ ...s, verifiedAsOf: { ...s.verifiedAsOf, ALL: e.target.value } }))} />
        </div>
      </div>
      <p className="text-xs text-slate-500">The green “Rules verified as of …” badge only appears once you set a date. Set it only after you have actually checked the rules.</p>
      <button type="button" className="btn-ghost" onClick={() => { updateSettings((s) => { const n = { ...s.countryNotes }; delete n[code]; const v = { ...s.verifiedAsOf }; delete v[code]; return { ...s, countryNotes: n, verifiedAsOf: v }; }); toast(`Cleared notes for ${c.name}.`, 'info'); }}>Clear this country’s note and date</button>
    </div>
  );
}

/* ---------------------------------------------------------------- Pricing */
function PricingTab() {
  const { settings, updateSettings, toast } = useApp();
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return ALL_TEMPLATES.filter((t) => !s || t.title.toLowerCase().includes(s) || t.id.includes(s));
  }, [q]);
  const setOv = (id: string, patch: { free?: boolean; priceUSD?: number }) =>
    updateSettings((s) => ({ ...s, templateOverrides: { ...s.templateOverrides, [id]: { ...s.templateOverrides[id], ...patch } } }));
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <input className="input max-w-xs" placeholder="Filter templates…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Filter templates" />
        <button type="button" className="btn-ghost" onClick={() => { updateSettings((s) => ({ ...s, templateOverrides: {} })); toast('Prices reset to defaults.', 'info'); }}>Reset all to defaults</button>
        <span className="text-xs text-slate-500">Prices are in USD and converted for each country.</span>
      </div>
      <div className="max-h-[52vh] overflow-auto rounded-lg border border-slate-200">
        <table className="w-full text-left text-sm">
          <thead className="sticky top-0 bg-slate-100 text-xs uppercase tracking-wide text-slate-500">
            <tr><th className="px-3 py-2">Template</th><th className="px-3 py-2">Category</th><th className="px-3 py-2">Free</th><th className="px-3 py-2">USD price</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {list.map((t) => {
              const ov = settings.templateOverrides[t.id];
              const eff = effectiveUSD(t, settings);
              const free = eff <= 0;
              const priceVal = ov?.priceUSD ?? t.priceUSD;
              return (
                <tr key={t.id}>
                  <td className="px-3 py-2 font-medium text-navy">{t.title}</td>
                  <td className="px-3 py-2 text-slate-500">{CATEGORIES.find((c) => c.id === t.category)?.short}</td>
                  <td className="px-3 py-2">
                    <input type="checkbox" className="h-5 w-5 accent-emerald-600" checked={free} aria-label={`${t.title} is free`} onChange={(e) => setOv(t.id, e.target.checked ? { free: true } : { free: false, priceUSD: priceVal > 0 ? priceVal : 3 })} />
                  </td>
                  <td className="px-3 py-2">
                    <input type="number" min="0" max="99" step="0.5" disabled={free} className="input !w-24 !py-1.5" value={free ? 0 : priceVal} aria-label={`${t.title} price in USD`} onChange={(e) => { const n = Number(e.target.value); if (Number.isFinite(n) && n >= 0 && n <= 99) setOv(t.id, { free: false, priceUSD: n }); }} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- Branding */
function BrandingTab({ customLogo, setCustomLogo }: { customLogo: string | null; setCustomLogo: (v: string | null) => void }) {
  const { settings, updateSettings, toast } = useApp();
  const ref = useRef<HTMLInputElement | null>(null);
  return (
    <div className="max-w-2xl space-y-4">
      <div>
        <p className="label">Header logo</p>
        <div className="flex flex-wrap items-center gap-3">
          <span className="grid h-14 w-14 place-items-center rounded-xl border border-slate-200 bg-white p-1">
            <img src={customLogo ?? '/logo.png'} alt="Current logo" className="h-full w-full object-contain" />
          </span>
          <button type="button" className="btn-ghost" onClick={() => ref.current?.click()}><IconUpload width={16} height={16} /> Upload logo</button>
          {customLogo && <button type="button" className="btn-ghost" onClick={() => { setCustomLogo(null); toast('Default logo restored.', 'info'); }}>Use default</button>}
          <input ref={ref} type="file" accept="image/*" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; try { setCustomLogo(await readLogo(f)); toast('Logo updated on this browser.'); } catch (err) { toast(err instanceof Error ? err.message : 'Upload failed', 'err'); } }} />
        </div>
        <p className="mt-2 text-xs text-slate-500">An upload is stored in this browser only. To change the logo for every visitor, replace <code className="rounded bg-slate-100 px-1">public/logo.png</code> in your repository and redeploy.</p>
      </div>
      <div>
        <label className="label" htmlFor="b-name">Business name (shown in legal pages and footer)</label>
        <input id="b-name" className="input" value={settings.businessName} onChange={(e) => updateSettings((s) => ({ ...s, businessName: e.target.value }))} placeholder="GlobalDocx Pro" />
      </div>
      <div>
        <label className="label" htmlFor="b-mail">Support email (shown in Privacy and Terms)</label>
        <input id="b-mail" type="email" className="input" value={settings.supportEmail} onChange={(e) => updateSettings((s) => ({ ...s, supportEmail: e.target.value }))} placeholder="support@yourdomain.com" />
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- PIN */
function SecurityTab() {
  const { settings, updateSettings, toast } = useApp();
  const [cur, setCur] = useState('');
  const [n1, setN1] = useState('');
  const [n2, setN2] = useState('');
  const d4 = (v: string) => v.replace(/\D/g, '').slice(0, 4);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (cur !== settings.pin) return toast('Current PIN is incorrect.', 'err');
    if (!/^\d{4}$/.test(n1)) return toast('The new PIN must be exactly 4 digits.', 'err');
    if (n1 !== n2) return toast('The two new PINs do not match.', 'err');
    updateSettings((s) => ({ ...s, pin: n1 }));
    setCur(''); setN1(''); setN2('');
    toast('PIN changed.');
  };
  return (
    <form onSubmit={submit} className="max-w-sm space-y-3">
      {[['Current PIN', cur, setCur], ['New 4-digit PIN', n1, setN1], ['Repeat new PIN', n2, setN2]].map(([label, val, set]) => (
        <div key={label as string}>
          <label className="label">{label as string}</label>
          <input type="password" inputMode="numeric" maxLength={4} className="input tracking-[0.5em]" value={val as string} onChange={(e) => (set as (v: string) => void)(d4(e.target.value))} autoComplete="off" />
        </div>
      ))}
      <button type="submit" className="btn-dark">Change PIN</button>
      <p className="text-xs text-slate-500">The PIN is a convenience lock stored in this browser. It keeps casual visitors out of the panel but is not server-side security, so never put secrets here. Your PIN is never included in exported files.</p>
    </form>
  );
}

/* ---------------------------------------------------------------- Publish */
function PublishTab({ onExport, onImport, hasLocal, onReset }: { onExport: () => void; onImport: (raw: unknown) => void; hasLocal: boolean; onReset: () => void }) {
  const { toast } = useApp();
  const ref = useRef<HTMLInputElement | null>(null);
  return (
    <div className="max-w-2xl space-y-4">
      <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm leading-relaxed text-slate-700">
        <p className="mb-1 font-bold text-navy">How to publish your changes to every visitor</p>
        <ol className="list-decimal space-y-1 pl-5">
          <li>Click <strong>Export settings</strong> to download <code className="rounded bg-white px-1">globaldocx-updates.json</code>.</li>
          <li>Replace <code className="rounded bg-white px-1">public/globaldocx-updates.json</code> in your GitHub repository with it and commit.</li>
          <li>Vercel redeploys automatically and all visitors get the new ticker, notes, prices and PayPal details.</li>
        </ol>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-primary" onClick={onExport}><IconDownload width={16} height={16} /> Export settings (globaldocx-updates.json)</button>
        <button type="button" className="btn-ghost" onClick={() => ref.current?.click()}><IconUpload width={16} height={16} /> Import settings</button>
        <input ref={ref} type="file" accept="application/json,.json" className="hidden" onChange={async (e) => {
          const f = e.target.files?.[0]; e.target.value = '';
          if (!f) return;
          try { onImport(JSON.parse(await f.text())); } catch { toast('That file is not valid JSON.', 'err'); }
        }} />
      </div>
      <div className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
        {hasLocal ? 'This browser has local admin changes that override the published file.' : 'This browser is showing the published settings (no local changes).'}
        {hasLocal && <button type="button" className="ml-2 font-semibold text-red-600 underline" onClick={onReset}>Discard local changes</button>}
      </div>
    </div>
  );
}
