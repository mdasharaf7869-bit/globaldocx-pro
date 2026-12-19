import { useEffect, useMemo, useRef, useState } from 'react';
import { ALL_TEMPLATES } from '../data';
import { CATEGORIES } from '../data/categories';
import { COUNTRIES } from '../data/countries';
import { useApp } from '../context/AppContext';
import { exportSettingsJson, mergeSettings } from '../lib/settings';
import type { Settings, TickerItem, TickerTag } from '../lib/settings';
import { effectiveUSD } from '../lib/pricing';
import { readLogo } from '../lib/image';
import { uid } from '../lib/format';
import Modal from './Modal';
import { IconCheck, IconDownload, IconTrash, IconUpload } from './Icons';

type Tab = 'payments' | 'ticker' | 'countries' | 'pricing' | 'currency' | 'branding' | 'account';
const TABS: { id: Tab; label: string }[] = [
  { id: 'payments', label: '💳 PayPal' },
  { id: 'ticker', label: '📢 Notices' },
  { id: 'countries', label: '🌍 Country notes' },
  { id: 'pricing', label: '🏷️ Pricing' },
  { id: 'currency', label: '💱 Currency' },
  { id: 'branding', label: '🎨 Branding' },
  { id: 'account', label: '🔐 Account' },
];

interface TabProps {
  d: Settings;
  set: (fn: (s: Settings) => Settings) => void;
}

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
  const { adminOpen, setAdminOpen, admin, supabaseConfigured } = useApp();
  if (!adminOpen) return null;
  const close = () => setAdminOpen(false);
  if (!supabaseConfigured) {
    return (
      <Modal open onClose={close} title="Admin access" size="md">
        <div className="space-y-3 text-sm leading-relaxed text-slate-700">
          <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-amber-900">
            Supabase is not connected yet, so the admin panel is switched off.
          </p>
          <p>Add <code className="rounded bg-slate-100 px-1">VITE_SUPABASE_URL</code> and <code className="rounded bg-slate-100 px-1">VITE_SUPABASE_ANON_KEY</code> as environment variables (Vercel → Settings → Environment Variables, or a local <code className="rounded bg-slate-100 px-1">.env</code> file), then redeploy. Step-by-step instructions are in <strong>README.md</strong>.</p>
        </div>
      </Modal>
    );
  }
  return admin ? <Panel onClose={close} /> : <Login onClose={close} />;
}

/* ---------------------------------------------------------------- Login */
function Login({ onClose }: { onClose: () => void }) {
  const { signIn } = useApp();
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [fails, setFails] = useState(0);
  const [lockedUntil, setLockedUntil] = useState(0);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (lockedUntil <= Date.now()) return;
    const h = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(h);
  }, [lockedUntil]);
  const remaining = Math.max(0, Math.ceil((lockedUntil - now) / 1000));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || remaining > 0) return;
    setBusy(true);
    setErr('');
    const msg = await signIn(email, pw);
    setBusy(false);
    setPw('');
    if (msg) {
      setErr(msg);
      const f = fails + 1;
      setFails(f);
      if (f >= 5) {
        setLockedUntil(Date.now() + 30000);
        setNow(Date.now());
        setFails(0);
      }
    }
  };

  return (
    <Modal open onClose={onClose} title="Admin sign in" size="sm">
      <form onSubmit={submit} className="space-y-4">
        <p className="text-sm text-slate-600">Sign in with the administrator email and password created in Supabase.</p>
        <div>
          <label className="label" htmlFor="adm-email">Email</label>
          <input id="adm-email" autoFocus type="email" inputMode="email" autoComplete="username" required className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="adm-pw">Password</label>
          <div className="relative">
            <input id="adm-pw" type={show ? 'text' : 'password'} autoComplete="current-password" required className="input pr-16" value={pw} onChange={(e) => setPw(e.target.value)} />
            <button type="button" onClick={() => setShow((v) => !v)} className="absolute right-1 top-1/2 -translate-y-1/2 rounded-md px-3 py-2 text-xs font-semibold text-slate-500 hover:text-slate-800" aria-pressed={show}>{show ? 'Hide' : 'Show'}</button>
          </div>
        </div>
        {err && <p role="alert" className="text-sm font-medium text-red-600">{err}</p>}
        {remaining > 0 && <p className="text-sm font-medium text-red-600">Too many attempts. Try again in {remaining}s.</p>}
        <button type="submit" disabled={busy || remaining > 0 || !email || !pw} className="btn-dark w-full">{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </Modal>
  );
}

/* ---------------------------------------------------------------- Panel */
function Panel({ onClose }: { onClose: () => void }) {
  const { settings, saveSettings, toast } = useApp();
  const [draft, setDraft] = useState<Settings>(settings);
  const [base, setBase] = useState<Settings>(settings);
  const [tab, setTab] = useState<Tab>('payments');
  const [saving, setSaving] = useState(false);
  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(base), [draft, base]);

  const save = async () => {
    const cid = draft.paypalClientId.trim();
    const link = draft.paypalMeLink.trim();
    if (cid && !/^[A-Za-z0-9_-]{20,}$/.test(cid)) {
      setTab('payments');
      return toast('That does not look like a PayPal Client ID (a long string of letters and numbers).', 'err');
    }
    if (link && !/^(https:\/\/)?(www\.)?(paypal\.me\/|paypal\.com\/)[^\s]+$/i.test(link) && !/^[A-Za-z0-9._-]{3,40}$/.test(link)) {
      setTab('payments');
      return toast('Use a link like https://paypal.me/YourName', 'err');
    }
    const clean: Settings = { ...draft, paypalClientId: cid, paypalMeLink: link };
    setSaving(true);
    try {
      await saveSettings(clean);
      setDraft(clean);
      setBase(clean);
      toast('Saved. Every visitor sees the update now.');
    } catch (e) {
      toast(`Could not save: ${e instanceof Error ? e.message : 'unknown error'}`, 'err');
    } finally {
      setSaving(false);
    }
  };

  const tryClose = () => {
    if (dirty && !window.confirm('You have unsaved changes. Close without saving?')) return;
    onClose();
  };

  return (
    <Modal
      open
      onClose={tryClose}
      title="Admin dashboard"
      size="xl"
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-slate-500">{dirty ? 'Unsaved changes' : 'All changes saved'}</span>
          <div className="flex gap-2">
            <button type="button" className="btn-ghost" disabled={!dirty || saving} onClick={() => setDraft(base)}>Discard</button>
            <button type="button" className="btn-primary" disabled={!dirty || saving} onClick={save}><IconCheck width={16} height={16} /> {saving ? 'Saving…' : 'Save & publish'}</button>
          </div>
        </div>
      }
    >
      <div role="tablist" className="scrollbar-none mb-4 flex gap-2 overflow-x-auto pb-1">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className={`shrink-0 rounded-full border px-3.5 py-2 text-sm font-semibold transition ${tab === t.id ? 'border-brand bg-brand text-white' : 'border-slate-200 bg-white text-slate-700 hover:border-brand/50'}`}>
            {t.label}
          </button>
        ))}
      </div>
      {tab === 'payments' && <PaymentsTab d={draft} set={setDraft} />}
      {tab === 'ticker' && <TickerTab d={draft} set={setDraft} />}
      {tab === 'countries' && <CountriesTab d={draft} set={setDraft} />}
      {tab === 'pricing' && <PricingTab d={draft} set={setDraft} />}
      {tab === 'currency' && <CurrencyTab d={draft} set={setDraft} />}
      {tab === 'branding' && <BrandingTab d={draft} set={setDraft} />}
      {tab === 'account' && <AccountTab d={draft} set={setDraft} onSignedOut={onClose} />}
    </Modal>
  );
}

/* ---------------------------------------------------------------- PayPal */
function PaymentsTab({ d, set }: TabProps) {
  return (
    <div className="max-w-2xl space-y-4">
      <div>
        <label className="label" htmlFor="pp-id">Live PayPal Client ID</label>
        <input id="pp-id" className="input font-mono text-xs" value={d.paypalClientId} onChange={(e) => set((s) => ({ ...s, paypalClientId: e.target.value }))} placeholder="AbCd1234… (Live app, not Sandbox)" autoComplete="off" spellCheck={false} />
        <p className="mt-1 text-xs text-slate-500">Enables PayPal Smart Buttons (PayPal + cards). Find it in developer.paypal.com → Apps &amp; Credentials → Live. A Client ID is public by design; never paste the PayPal <em>Secret</em> here.</p>
      </div>
      <div>
        <label className="label" htmlFor="pp-me">PayPal.me / payment link</label>
        <input id="pp-me" className="input" value={d.paypalMeLink} onChange={(e) => set((s) => ({ ...s, paypalMeLink: e.target.value }))} placeholder="https://paypal.me/YourName" autoComplete="off" spellCheck={false} />
        <p className="mt-1 text-xs text-slate-500">Fallback that works worldwide. The amount and currency are added automatically. Payments through this link are confirmed by the customer, so check your PayPal activity.</p>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- Ticker */
function TickerTab({ d, set: setAll }: TabProps) {
  const items = d.ticker;
  const set = (fn: (t: TickerItem[]) => TickerItem[]) => setAll((s) => ({ ...s, ticker: fn(s.ticker) }));
  const tags: TickerTag[] = ['general', 'gulf', 'oil', 'tax', 'visa'];
  const [text, setText] = useState('');
  const [tag, setTag] = useState<TickerTag>('general');
  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-600">Items scroll in the bar at the top of the site and, when tagged “Gulf” or “Visa”, appear on the Gulf Hub notice board. After you press Save &amp; publish they update live for every visitor.</p>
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
function CountriesTab({ d: settings, set: updateSettings }: TabProps) {
  const { toast } = useApp();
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
function PricingTab({ d: settings, set: updateSettings }: TabProps) {
  const { toast } = useApp();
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
        <button type="button" className="btn-ghost" onClick={() => { updateSettings((s) => ({ ...s, templateOverrides: {} })); toast('Prices reset to defaults.', 'info'); }}>Reset all to built-in defaults</button>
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
function BrandingTab({ d: settings, set: updateSettings }: TabProps) {
  const { customLogo, setCustomLogo, toast } = useApp();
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
        <p className="mt-2 text-xs text-slate-500">An upload is stored in this browser only (preview). To change the logo for every visitor, replace <code className="rounded bg-slate-100 px-1">public/logo.png</code> in your repository and redeploy.</p>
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


/* ---------------------------------------------------------------- Currency */
function CurrencyTab({ d, set }: TabProps) {
  const { liveRates, ratesSource, ratesAt } = useApp();
  const list = useMemo(() => {
    const seen = new Map<string, string>();
    for (const c of COUNTRIES) if (c.currency !== 'USD' && !seen.has(c.currency)) seen.set(c.currency, c.name);
    return [...seen.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, []);
  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-600">
        Prices are converted from USD using live market rates ({ratesSource === 'live' ? 'fetched' : ratesSource === 'cached' ? 'cached' : 'built-in fallback'}
        {ratesAt ? `, ${new Date(ratesAt).toLocaleString()}` : ''}). Leave a field empty to use the live rate, or type your own rate (units of currency per 1 USD) to override it.
      </p>
      <div className="max-h-[52vh] overflow-auto rounded-lg border border-slate-200">
        <table className="w-full text-left text-sm">
          <thead className="sticky top-0 bg-slate-100 text-xs uppercase tracking-wide text-slate-500">
            <tr><th className="px-3 py-2">Currency</th><th className="px-3 py-2">Live rate</th><th className="px-3 py-2">Your override</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {list.map(([cur, name]) => (
              <tr key={cur}>
                <td className="px-3 py-2"><span className="font-semibold text-navy">{cur}</span> <span className="text-xs text-slate-500">{name}</span></td>
                <td className="px-3 py-2 tabular-nums text-slate-600">{liveRates[cur]}</td>
                <td className="px-3 py-2">
                  <input type="number" inputMode="decimal" min="0" step="any" className="input !w-28 !py-1.5" aria-label={`${cur} rate override`} value={d.currencyOverrides[cur] ?? ''} placeholder="auto"
                    onChange={(e) => {
                      const v = e.target.value;
                      set((s) => {
                        const o = { ...s.currencyOverrides };
                        const n = Number(v);
                        if (v === '' || !(n > 0)) delete o[cur];
                        else o[cur] = n;
                        return { ...s, currencyOverrides: o };
                      });
                    }} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- Account */
function AccountTab({ d, set, onSignedOut }: TabProps & { onSignedOut: () => void }) {
  const { admin, signOut, changePassword, settingsSource, lastSync, toast } = useApp();
  const [p1, setP1] = useState('');
  const [p2, setP2] = useState('');
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLInputElement | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (p1.length < 8) return toast('Use at least 8 characters.', 'err');
    if (p1 !== p2) return toast('The two passwords do not match.', 'err');
    setBusy(true);
    const err = await changePassword(p1);
    setBusy(false);
    if (err) return toast(err, 'err');
    setP1('');
    setP2('');
    toast('Password changed.');
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-slate-50 p-3 text-sm">
        <span>Signed in as <strong className="break-all">{admin?.email}</strong></span>
        <button type="button" className="btn-ghost" onClick={async () => { await signOut(); onSignedOut(); toast('Signed out.', 'info'); }}>Sign out</button>
      </div>
      <p className="text-xs text-slate-500">
        Data source: {settingsSource === 'live' ? 'live from Supabase' : settingsSource === 'cached' ? 'last known copy (offline)' : 'built-in defaults'}
        {lastSync ? ` · synced ${new Date(lastSync).toLocaleTimeString()}` : ''}. Changes are checked by the database itself, so they only work while you are signed in as an administrator.
      </p>
      <form onSubmit={submit} className="max-w-sm space-y-3">
        <p className="text-sm font-bold text-navy">Change password</p>
        <div>
          <label className="label" htmlFor="np1">New password</label>
          <input id="np1" type="password" autoComplete="new-password" className="input" value={p1} onChange={(e) => setP1(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="np2">Repeat new password</label>
          <input id="np2" type="password" autoComplete="new-password" className="input" value={p2} onChange={(e) => setP2(e.target.value)} />
        </div>
        <button type="submit" className="btn-dark" disabled={busy}>{busy ? 'Saving…' : 'Change password'}</button>
      </form>
      <div>
        <p className="mb-2 text-sm font-bold text-navy">Backup</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-ghost" onClick={() => { download('globaldocx-backup.json', exportSettingsJson(d)); toast('Backup downloaded.'); }}><IconDownload width={16} height={16} /> Download backup</button>
          <button type="button" className="btn-ghost" onClick={() => ref.current?.click()}><IconUpload width={16} height={16} /> Load backup into editor</button>
          <input ref={ref} type="file" accept="application/json,.json" className="hidden" onChange={async (e) => {
            const f = e.target.files?.[0]; e.target.value = '';
            if (!f) return;
            try { const parsed: unknown = JSON.parse(await f.text()); set((s) => mergeSettings(s, parsed)); toast('Backup loaded. Review it, then press Save & publish.', 'info'); } catch { toast('That file is not valid JSON.', 'err'); }
          }} />
        </div>
      </div>
    </div>
  );
}
