import { useEffect, useMemo, useRef, useState } from 'react';
import { ALL_TEMPLATES } from '../data';
import { CATEGORIES } from '../data/categories';
import { COUNTRIES } from '../data/countries';
import { useApp } from '../context/AppContext';
import type { TickerItem, TickerTag } from '../lib/settings';
import { effectiveUSD } from '../lib/pricing';
import { rateStatus, refreshRates, clearRateCache } from '../lib/rates';
import { readLogo } from '../lib/image';
import { uid } from '../lib/format';
import Modal from './Modal';
import { IconCheck, IconTrash, IconUpload } from './Icons';

type Tab = 'payments' | 'ticker' | 'countries' | 'pricing' | 'branding' | 'rates';
const TABS: { id: Tab; label: string }[] = [
  { id: 'payments', label: '💳 PayPal' },
  { id: 'ticker', label: '📢 Ticker' },
  { id: 'countries', label: '🌍 Country notes' },
  { id: 'pricing', label: '🏷️ Pricing' },
  { id: 'rates', label: '💱 Rates' },
  { id: 'branding', label: '🎨 Branding' },
];

/* ---------------------------------------------------------------- login gate */
function LoginGate() {
  const { signIn, toast, setAdminOpen } = useApp();
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setErr(null);
    const r = await signIn(email, pw);
    setBusy(false);
    if (!r.ok) {
      setErr(r.error ?? 'Sign-in failed.');
      return;
    }
    setPw('');
    toast('Welcome back, admin.');
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <p className="text-sm text-slate-600">Admin access is protected by Supabase Authentication. Only the site owner’s email address can sign in — there is no PIN or password stored anywhere in this app’s code.</p>
      <div>
        <label className="label" htmlFor="adm-email">Email</label>
        <input id="adm-email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required />
      </div>
      <div>
        <label className="label" htmlFor="adm-pw">Password</label>
        <input id="adm-pw" type="password" className="input" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" required />
      </div>
      {err && <p className="text-sm font-medium text-red-600">{err}</p>}
      <button type="submit" disabled={busy || !email || !pw} className="btn-dark w-full">
        {busy ? 'Signing in…' : 'Sign in'}
      </button>
      <p className="text-xs text-slate-500">
        The admin email is created once in your Supabase dashboard (Authentication → Add user) and added to the <code className="rounded bg-slate-100 px-1">admin_emails</code> allowlist. See README for the exact steps.
      </p>
      <button type="button" className="btn-ghost w-full" onClick={() => setAdminOpen(false)}>Close</button>
    </form>
  );
}

/* ---------------------------------------------------------------- shell */
export default function AdminModal() {
  const { adminOpen, setAdminOpen, isAdmin, authLoading, session, signOut, settings, setLocalSettingsView, toast, customLogo, setCustomLogo, rates, rateInfo } = useApp();
  const [tab, setTab] = useState<Tab>('payments');

  useEffect(() => {
    if (!adminOpen) setLocalSettingsView(null);
  }, [adminOpen, setLocalSettingsView]);

  if (!adminOpen) return null;

  const signedIn = !!session && isAdmin;

  return (
    <Modal open onClose={() => setAdminOpen(false)} title={signedIn ? 'Admin panel (server-secured)' : 'Admin access'} size={signedIn ? 'xl' : 'sm'}>
      {!signedIn ? (
        authLoading ? (
          <p className="py-6 text-center text-sm text-slate-500">Checking your session…</p>
        ) : (
          <LoginGate />
        )
      ) : (
        <div>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm">
            <span className="font-medium text-navy">
              Signed in as <strong>{session?.user.email}</strong> — every change below is saved directly to the database and goes live worldwide instantly.
            </span>
            <button type="button" className="btn-ghost !px-3 !py-1.5 text-xs" onClick={() => { void signOut(); toast('Signed out.', 'info'); }}>Sign out</button>
          </div>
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
          {tab === 'rates' && <RatesTab rates={rates} rateInfo={rateInfo} />}
          {tab === 'branding' && <BrandingTab customLogo={customLogo} setCustomLogo={setCustomLogo} />}
        </div>
      )}
    </Modal>
  );
}

/* ---------------------------------------------------------------- shared save hook */
function useSettingsSaver() {
  const { settings, setLocalSettingsView, toast, session } = useApp();
  const [saving, setSaving] = useState(false);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const email = (session?.user.email ?? '') as string;

  /** Edit values live in the panel (no localStorage write — tamper-proof). */
  const edit = (fn: (s: typeof settings) => typeof settings) => setLocalSettingsView(fn(settings));

  /** Persist the current view to Supabase. Returns true on success. */
  const save = async (): Promise<boolean> => {
    setSaving(true);
    try {
      const { supabase } = await import('../lib/supabase');
      if (!supabase) {
        toast('Supabase is not configured — changes cannot be saved.', 'err');
        return false;
      }
      const { error } = await supabase
        .from('site_settings')
        .upsert({
          id: 'global',
          paypal_client_id: settings.paypalClientId,
          paypal_me_link: settings.paypalMeLink,
          ticker: settings.ticker,
          country_notes: settings.countryNotes,
          verified_as_of: settings.verifiedAsOf,
          support_email: settings.supportEmail,
          business_name: settings.businessName,
          updated_at: new Date().toISOString(),
        });
      if (error) throw error;
      setLocalSettingsView(null);
      toast('Saved — live for every visitor.');
      return true;
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Save failed — are you signed in as the admin?', 'err');
      return false;
    } finally {
      setSaving(false);
    }
  };
  void email;
  return { edit, save, saving };
}

/* ---------------------------------------------------------------- PayPal */
function PaymentsTab() {
  const { settings, toast } = useApp();
  const { edit, save, saving } = useSettingsSaver();
  const saveBoth = async () => {
    const cid = settings.paypalClientId.trim();
    const link = settings.paypalMeLink.trim();
    if (cid && !/^[A-Za-z0-9_-]{20,}$/.test(cid)) return toast('That does not look like a PayPal Client ID (it is a long string of letters and numbers).', 'err');
    if (link && !/^(https:\/\/)?(www\.)?(paypal\.me\/|paypal\.com\/)[^\s]+$/i.test(link) && !/^[A-Za-z0-9._-]{3,40}$/.test(link)) return toast('Use a link like https://paypal.me/YourName', 'err');
    await save();
  };
  return (
    <div className="max-w-2xl space-y-4">
      <div>
        <label className="label" htmlFor="pp-id">Live PayPal Client ID</label>
        <input id="pp-id" className="input font-mono text-xs" value={settings.paypalClientId} onChange={(e) => edit((s) => ({ ...s, paypalClientId: e.target.value }))} placeholder="AbCd1234… (Live app, not Sandbox)" autoComplete="off" spellCheck={false} />
        <p className="mt-1 text-xs text-slate-500">Enables PayPal Smart Buttons (PayPal + cards). Find it in developer.paypal.com → Apps &amp; Credentials → Live.</p>
      </div>
      <div>
        <label className="label" htmlFor="pp-me">PayPal.me / payment link</label>
        <input id="pp-me" className="input" value={settings.paypalMeLink} onChange={(e) => edit((s) => ({ ...s, paypalMeLink: e.target.value }))} placeholder="https://paypal.me/YourName" autoComplete="off" spellCheck={false} />
        <p className="mt-1 text-xs text-slate-500">Fallback that works worldwide. The amount and currency are added to the link automatically.</p>
      </div>
      <button type="button" onClick={saveBoth} disabled={saving} className="btn-primary"><IconCheck width={16} height={16} /> {saving ? 'Saving…' : 'Save to database'}</button>
    </div>
  );
}

/* ---------------------------------------------------------------- Ticker */
function TickerTab() {
  const { settings, toast } = useApp();
  const { edit, save, saving } = useSettingsSaver();
  const items = settings.ticker;
  const set = (fn: (t: TickerItem[]) => TickerItem[]) => edit((s) => ({ ...s, ticker: fn(s.ticker) }));
  const tags: TickerTag[] = ['general', 'gulf', 'oil', 'tax', 'visa'];
  const [text, setText] = useState('');
  const [tag, setTag] = useState<TickerTag>('general');
  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-600">Items scroll in the bar at the top of the site and appear instantly for all visitors. “Gulf” and “Visa” items also appear on the Gulf Hub notice board.</p>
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
      <button type="button" className="btn-primary" disabled={saving} onClick={() => void save()}><IconCheck width={16} height={16} /> {saving ? 'Saving…' : 'Save to database'}</button>
    </div>
  );
}

/* ---------------------------------------------------------------- Country notes */
function CountriesTab() {
  const { settings, toast } = useApp();
  const { edit, save, saving } = useSettingsSaver();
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
        <textarea id="cn-n" className="input" rows={4} value={note} onChange={(e) => edit((s) => ({ ...s, countryNotes: { ...s.countryNotes, [code]: e.target.value } }))} placeholder="e.g. From 1 March, tenancy contracts must be registered within 30 days." />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="cn-d">“Rules verified as of” date for {c.name}</label>
          <input id="cn-d" type="date" className="input" value={date} onChange={(e) => edit((s) => ({ ...s, verifiedAsOf: { ...s.verifiedAsOf, [code]: e.target.value } }))} />
        </div>
        <div>
          <label className="label" htmlFor="cn-all">Default date for all countries</label>
          <input id="cn-all" type="date" className="input" value={settings.verifiedAsOf.ALL ?? ''} onChange={(e) => edit((s) => ({ ...s, verifiedAsOf: { ...s.verifiedAsOf, ALL: e.target.value } }))} />
        </div>
      </div>
      <p className="text-xs text-slate-500">The green “Rules verified as of …” badge only appears once you set a date. Set it only after you have actually checked the rules.</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-ghost" onClick={() => { edit((s) => { const n = { ...s.countryNotes }; delete n[code]; const v = { ...s.verifiedAsOf }; delete v[code]; return { ...s, countryNotes: n, verifiedAsOf: v }; }); toast(`Cleared notes for ${c.name} — press Save to publish.`, 'info'); }}>Clear this country’s note and date</button>
        <button type="button" className="btn-primary" disabled={saving} onClick={() => void save()}><IconCheck width={16} height={16} /> {saving ? 'Saving…' : 'Save to database'}</button>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- Pricing */
function PricingTab() {
  const { settings, toast } = useApp();
  const { edit, save, saving } = useSettingsSaver();
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return ALL_TEMPLATES.filter((t) => !s || t.title.toLowerCase().includes(s) || t.id.includes(s));
  }, [q]);
  const setOv = (id: string, patch: { free?: boolean; priceUSD?: number }) =>
    edit((s) => ({ ...s, templateOverrides: { ...s.templateOverrides, [id]: { ...s.templateOverrides[id], ...patch } } }));
  const dirty = Object.keys(settings.templateOverrides).length > 0;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <input className="input max-w-xs" placeholder="Filter templates…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Filter templates" />
        <button type="button" className="btn-ghost" onClick={() => { edit((s) => ({ ...s, templateOverrides: {} })); toast('Prices reset to catalog defaults — press Save to publish.', 'info'); }}>Reset all to defaults</button>
        <span className="text-xs text-slate-500">Prices are in USD and auto-converted for each country using live exchange rates.</span>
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
      <button type="button" className="btn-primary" disabled={saving || !dirty} onClick={() => void save()}><IconCheck width={16} height={16} /> {saving ? 'Saving…' : 'Save all prices to database'}</button>
    </div>
  );
}

/* ---------------------------------------------------------------- Rates */
function RatesTab({ rates, rateInfo }: { rates: Record<string, number>; rateInfo: { live: boolean; fetchedAt: number | null } }) {
  const cur = useMemo(() => ['USD', 'EUR', 'GBP', 'AED', 'SAR', 'INR', 'PKR', 'NGN', 'PHP', 'ZAR'].filter((c) => rates[c]), [rates]);
  return (
    <div className="max-w-2xl space-y-4">
      <div className={`rounded-lg border p-3 text-sm ${rateInfo.live ? 'border-emerald-200 bg-emerald-50 text-navy' : 'border-amber-300 bg-amber-50 text-amber-900'}`}>
        {rateInfo.live
          ? `Live market rates active — fetched ${rateInfo.fetchedAt ? new Date(rateInfo.fetchedAt).toLocaleString() : ''} from open.er-api.com. All 50 countries price themselves automatically.`
          : 'Showing bundled fallback rates. Live fetch from open.er-api.com will retry automatically (cached 12 hours).'}
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-primary" onClick={() => refreshRates(true)}>Refresh rates now</button>
        <button type="button" className="btn-ghost" onClick={() => { clearRateCache(); refreshRates(true); }}>Clear cache & refetch</button>
      </div>
      <div className="rounded-lg border border-slate-200">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-100 text-xs uppercase tracking-wide text-slate-500">
            <tr><th className="px-3 py-2">Currency</th><th className="px-3 py-2">Per 1 USD</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {cur.map((c) => (
              <tr key={c}><td className="px-3 py-2 font-medium text-navy">{c}</td><td className="px-3 py-2 font-mono text-xs">{rates[c]}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- Branding */
function BrandingTab({ customLogo, setCustomLogo }: { customLogo: string | null; setCustomLogo: (v: string | null) => void }) {
  const { settings, toast } = useApp();
  const { edit, save, saving } = useSettingsSaver();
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
        <input id="b-name" className="input" value={settings.businessName} onChange={(e) => edit((s) => ({ ...s, businessName: e.target.value }))} placeholder="GlobalDocx Pro" />
      </div>
      <div>
        <label className="label" htmlFor="b-mail">Support email (shown in Privacy and Terms)</label>
        <input id="b-mail" type="email" className="input" value={settings.supportEmail} onChange={(e) => edit((s) => ({ ...s, supportEmail: e.target.value }))} placeholder="support@yourdomain.com" />
      </div>
      <button type="button" className="btn-primary" disabled={saving} onClick={() => void save()}><IconCheck width={16} height={16} /> {saving ? 'Saving…' : 'Save to database'}</button>
    </div>
  );
}
