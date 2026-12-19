import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { COUNTRIES } from '../data/countries';
import { useApp } from '../context/AppContext';
import { KEYS, lsGet, lsRemove, lsSet } from '../lib/storage';
import { slugFile, todayISO, uid } from '../lib/format';
import { renderToPdf } from '../lib/pdf';
import { readLogo } from '../lib/image';
import InvoiceSheet from './InvoiceSheet';
import type { InvoiceState } from './InvoiceSheet';
import ScaledPaper from './ScaledPaper';
import CheckoutModal from './CheckoutModal';
import Modal from './Modal';
import { IconBack, IconDownload, IconPlus, IconPrint, IconReset, IconSparkle, IconTrash, IconUpload } from './Icons';

interface CurrencyOpt {
  code: string;
  symbol: string;
  label: string;
}

const EURO = ['DE', 'FR', 'NL', 'IE', 'ES', 'IT', 'PT', 'BE', 'AT', 'FI', 'GR'];
const CURRENCIES: CurrencyOpt[] = (() => {
  const seen = new Map<string, CurrencyOpt>();
  for (const c of COUNTRIES) {
    if (seen.has(c.currency)) continue;
    const sym = c.symbol === c.currency ? '' : ` ${c.symbol}`;
    seen.set(c.currency, {
      code: c.currency,
      symbol: c.symbol,
      label: c.currency === 'EUR' ? 'EUR € — Euro (Eurozone)' : `${c.currency}${sym} — ${c.name}`,
    });
  }
  void EURO;
  return Array.from(seen.values()).sort((a, b) => a.code.localeCompare(b.code));
})();

function taxLabelFor(code: string, region: string): string {
  if (code === 'US') return 'Sales Tax';
  if (code === 'IN' || code === 'AU' || code === 'NZ' || code === 'SG' || code === 'CA') return 'GST';
  if (region === 'Europe & UK' || region === 'Middle East (Gulf)' || code === 'GB') return 'VAT';
  return 'Tax';
}

const newItem = (desc = '', qty = '1', price = ''): InvoiceState['items'][number] => ({ id: uid('i'), desc, qty, price });

function blank(countryCode: string): InvoiceState {
  const c = COUNTRIES.find((x) => x.code === countryCode) ?? COUNTRIES[0];
  const due = new Date();
  due.setDate(due.getDate() + 14);
  const p = (n: number) => String(n).padStart(2, '0');
  return {
    currency: c.currency,
    symbol: c.symbol,
    currencyTouched: false,
    taxLabel: taxLabelFor(c.code, c.region),
    number: `INV-${new Date().getFullYear()}-001`,
    issueDate: todayISO(),
    dueDate: `${due.getFullYear()}-${p(due.getMonth() + 1)}-${p(due.getDate())}`,
    fromName: '', fromAddress: '', fromTax: '', fromEmail: '', fromPhone: '', logo: null,
    toName: '', toAddress: '', toTax: '', toEmail: '',
    items: [newItem()],
    discountPct: '', taxPct: '', paid: '', notes: 'Thank you for your business.', payment: '',
  };
}

function sample(base: InvoiceState): InvoiceState {
  return {
    ...base,
    fromName: 'Northwind Consulting Ltd',
    fromAddress: '12 Harbour Street\nBusiness Bay',
    fromTax: 'TAX-204518',
    fromEmail: 'accounts@northwind.example',
    fromPhone: '+1 555 010 2030',
    toName: 'Bluewave Trading Co.',
    toAddress: '88 Market Road\nCentral District',
    toTax: '',
    toEmail: 'finance@bluewave.example',
    items: [newItem('Project management services (March)', '1', '2400'), newItem('Site visit and reporting', '2', '350'), newItem('Software licence (annual)', '3', '120')],
    discountPct: '5',
    taxPct: '10',
    paid: '500',
    notes: 'Payment due within 14 days. Late payments may incur interest.',
    payment: 'Bank: Example Bank\nAccount name: Northwind Consulting Ltd\nIBAN / Account no.: 0000 0000 0000\nSWIFT / BIC: EXAMPLEXXX',
  };
}

function load(countryCode: string): InvoiceState {
  const s = lsGet<Partial<InvoiceState> | null>(KEYS.invoice, null);
  const b = blank(countryCode);
  if (!s || typeof s !== 'object') return b;
  return { ...b, ...s, items: Array.isArray(s.items) && s.items.length ? s.items : b.items };
}

export default function InvoiceStudio({ onBack }: { onBack: () => void }) {
  const { country, toast } = useApp();
  const [inv, setInv] = useState<InvoiceState>(() => load(country.code));
  const [pane, setPane] = useState<'form' | 'preview'>('form');
  const [checkout, setCheckout] = useState<null | 'pdf' | 'print'>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState<'idle' | 'saving' | 'saved'>('idle');
  const first = useRef(true);
  const fileRef = useRef<HTMLInputElement | null>(null);

  // follow the selected country until the user picks a currency themselves
  useEffect(() => {
    setInv((s) => (s.currencyTouched ? s : { ...s, currency: country.currency, symbol: country.symbol, taxLabel: taxLabelFor(country.code, country.region) }));
  }, [country]);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setSaved('saving');
    const h = window.setTimeout(() => {
      lsSet(KEYS.invoice, inv);
      setSaved('saved');
    }, 450);
    return () => window.clearTimeout(h);
  }, [inv]);

  const [printHost, setPrintHost] = useState<HTMLElement | null>(null);
  useEffect(() => {
    const el = document.createElement('div');
    el.id = 'print-root';
    document.body.appendChild(el);
    setPrintHost(el);
    return () => el.remove();
  }, []);

  const set = <K extends keyof InvoiceState>(k: K, v: InvoiceState[K]) => setInv((s) => ({ ...s, [k]: v }));
  const setItem = (id: string, k: 'desc' | 'qty' | 'price', v: string) => setInv((s) => ({ ...s, items: s.items.map((i) => (i.id === id ? { ...i, [k]: v } : i)) }));
  const addItem = () => setInv((s) => ({ ...s, items: [...s.items, newItem()] }));
  const delItem = (id: string) => setInv((s) => ({ ...s, items: s.items.length > 1 ? s.items.filter((i) => i.id !== id) : s.items }));
  const pickCurrency = (code: string) => {
    const o = CURRENCIES.find((c) => c.code === code);
    if (o) setInv((s) => ({ ...s, currency: o.code, symbol: o.symbol, currencyTouched: true }));
  };

  const sheet = useMemo(() => <InvoiceSheet inv={inv} />, [inv]);

  const approved = async () => {
    const mode = checkout;
    setCheckout(null);
    if (!mode) return;
    if (mode === 'print') {
      window.setTimeout(() => window.print(), 150);
      return;
    }
    setBusy(true);
    try {
      await renderToPdf(<InvoiceSheet inv={inv} />, { filename: `Invoice-${slugFile(inv.number || 'invoice')}`, title: `Invoice ${inv.number}` });
      toast('Invoice PDF downloaded.');
    } catch (e) {
      console.error(e);
      toast('Could not create the PDF. Try Print and choose “Save as PDF”.', 'err');
    } finally {
      setBusy(false);
    }
  };

  const onLogo = async (f: File | undefined) => {
    if (!f) return;
    if (!/^image\//.test(f.type)) return toast('Please choose an image file.', 'err');
    try {
      set('logo', await readLogo(f));
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Logo upload failed.', 'err');
    }
  };

  const field = (label: string, node: React.ReactNode) => (
    <div>
      <label className="label">{label}</label>
      {node}
    </div>
  );
  const txt = (k: keyof InvoiceState & string, ph?: string) => (
    <input className="input" value={String(inv[k] ?? '')} placeholder={ph} onChange={(e) => set(k as 'fromName', e.target.value)} />
  );
  const area = (k: keyof InvoiceState & string, rows = 3, ph?: string) => (
    <textarea className="input" rows={rows} value={String(inv[k] ?? '')} placeholder={ph} onChange={(e) => set(k as 'fromName', e.target.value)} />
  );

  const form = (
    <div className={`space-y-4 ${pane === 'form' ? '' : 'hidden lg:block'}`}>
      <div className="card p-4">
        <div className="grid grid-cols-2 gap-2">
          <button type="button" className="btn-ghost !px-3 !py-2.5" onClick={() => setInv(sample(blank(country.code)))}>
            <IconSparkle width={16} height={16} /> Fill Sample Data
          </button>
          <button type="button" className="btn-ghost !px-3 !py-2.5" onClick={() => setConfirmReset(true)}>
            <IconReset width={16} height={16} /> Reset Form
          </button>
        </div>
        <p className="mt-2 text-xs text-slate-500">{saved === 'saving' ? 'Saving…' : saved === 'saved' ? 'Draft saved in your browser' : 'Auto-save is on'}</p>
      </div>

      <fieldset className="card space-y-3 p-4">
        <legend className="sr-only">Invoice details</legend>
        <h3 className="text-sm font-bold text-navy">Invoice details</h3>
        <div className="grid grid-cols-2 gap-3">
          {field('Invoice number', txt('number'))}
          {field(
            'Currency',
            <select className="input" value={inv.currency} onChange={(e) => pickCurrency(e.target.value)} aria-label="Invoice currency">
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
          )}
          {field('Issue date', <input type="date" className="input" value={inv.issueDate} onChange={(e) => set('issueDate', e.target.value)} />)}
          {field('Due date', <input type="date" className="input" value={inv.dueDate} onChange={(e) => set('dueDate', e.target.value)} />)}
        </div>
      </fieldset>

      <fieldset className="card space-y-3 p-4">
        <legend className="sr-only">Your business</legend>
        <h3 className="text-sm font-bold text-navy">From (your business)</h3>
        {field('Business / your name', txt('fromName'))}
        {field('Address', area('fromAddress', 2))}
        <div className="grid grid-cols-2 gap-3">
          {field('Tax / VAT / GST ID', txt('fromTax'))}
          {field('Phone', txt('fromPhone'))}
        </div>
        {field('Email', txt('fromEmail'))}
        <div>
          <label className="label">Logo (optional)</label>
          <div className="flex items-center gap-3">
            {inv.logo && <img src={inv.logo} alt="Your logo" className="h-12 max-w-[120px] rounded border border-slate-200 object-contain p-1" />}
            <button type="button" className="btn-ghost !py-2" onClick={() => fileRef.current?.click()}>
              <IconUpload width={16} height={16} /> {inv.logo ? 'Change' : 'Upload logo'}
            </button>
            {inv.logo && (
              <button type="button" className="text-sm font-semibold text-red-600 underline" onClick={() => set('logo', null)}>
                Remove
              </button>
            )}
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { void onLogo(e.target.files?.[0]); e.target.value = ''; }} />
          </div>
        </div>
      </fieldset>

      <fieldset className="card space-y-3 p-4">
        <legend className="sr-only">Client</legend>
        <h3 className="text-sm font-bold text-navy">Bill to (your client)</h3>
        {field('Client name', txt('toName'))}
        {field('Address', area('toAddress', 2))}
        <div className="grid grid-cols-2 gap-3">
          {field('Tax / VAT / GST ID', txt('toTax'))}
          {field('Email', txt('toEmail'))}
        </div>
      </fieldset>

      <fieldset className="card space-y-3 p-4">
        <legend className="sr-only">Items</legend>
        <h3 className="text-sm font-bold text-navy">Items</h3>
        {inv.items.map((it, idx) => (
          <div key={it.id} className="rounded-lg border border-slate-200 p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wide text-slate-400">Item {idx + 1}</span>
              <button type="button" onClick={() => delItem(it.id)} disabled={inv.items.length === 1} aria-label={`Delete item ${idx + 1}`} className="grid h-8 w-8 place-items-center rounded-md text-red-600 [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11 hover:bg-red-50 disabled:opacity-30">
                <IconTrash width={16} height={16} />
              </button>
            </div>
            <input className="input mb-2" placeholder="Description" value={it.desc} onChange={(e) => setItem(it.id, 'desc', e.target.value)} aria-label={`Item ${idx + 1} description`} />
            <div className="grid grid-cols-2 gap-2">
              <input className="input" type="number" inputMode="decimal" min="0" step="any" placeholder="Qty" value={it.qty} onChange={(e) => setItem(it.id, 'qty', e.target.value)} aria-label={`Item ${idx + 1} quantity`} />
              <input className="input" type="number" inputMode="decimal" min="0" step="any" placeholder="Unit price" value={it.price} onChange={(e) => setItem(it.id, 'price', e.target.value)} aria-label={`Item ${idx + 1} unit price`} />
            </div>
          </div>
        ))}
        <button type="button" className="btn-ghost w-full !py-2.5" onClick={addItem}>
          <IconPlus width={16} height={16} /> Add item
        </button>
        <div className="grid grid-cols-2 gap-3 pt-1">
          {field('Discount %', <input className="input" type="number" inputMode="decimal" min="0" max="100" step="any" value={inv.discountPct} onChange={(e) => set('discountPct', e.target.value)} />)}
          {field('Tax label', txt('taxLabel', 'VAT / GST / Sales Tax'))}
          {field(`${inv.taxLabel || 'Tax'} %`, <input className="input" type="number" inputMode="decimal" min="0" max="100" step="any" value={inv.taxPct} onChange={(e) => set('taxPct', e.target.value)} />)}
          {field('Amount already paid', <input className="input" type="number" inputMode="decimal" min="0" step="any" value={inv.paid} onChange={(e) => set('paid', e.target.value)} />)}
        </div>
      </fieldset>

      <fieldset className="card space-y-3 p-4">
        <legend className="sr-only">Payment and notes</legend>
        {field('Payment details (bank, UPI, PayPal…)', area('payment', 4))}
        {field('Notes & terms', area('notes', 3))}
      </fieldset>
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-5">
      <button type="button" onClick={onBack} className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-brand">
        <IconBack width={16} height={16} /> Back to Overview
      </button>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="flex flex-wrap items-center gap-2 text-xl font-extrabold text-navy sm:text-2xl">
            🧾 Free Global Invoice Maker <span className="chip bg-emerald-100 text-emerald-800">FREE</span>
          </h1>
          <p className="mt-1 text-sm text-slate-600">Any of {CURRENCIES.length} currencies from 50 countries. Totals, discount and tax are calculated for you.</p>
        </div>
        <div className="flex w-full gap-2 sm:w-auto">
          <button type="button" disabled={busy} className="btn-primary flex-1 sm:flex-none" onClick={() => setCheckout('pdf')}>
            <IconDownload width={17} height={17} /> {busy ? 'Creating PDF…' : 'Download PDF'}
          </button>
          <button type="button" className="btn-dark flex-1 sm:flex-none" onClick={() => setCheckout('print')}>
            <IconPrint width={17} height={17} /> Print
          </button>
        </div>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-slate-200 p-1 lg:hidden" role="tablist" aria-label="Editor view">
        {(['form', 'preview'] as const).map((p) => (
          <button key={p} type="button" role="tab" aria-selected={pane === p} onClick={() => setPane(p)} className={`rounded-lg py-2 text-sm font-semibold transition ${pane === p ? 'bg-white text-navy shadow' : 'text-slate-600'}`}>
            {p === 'form' ? 'Edit Form' : 'Live Preview'}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(320px,400px)_minmax(0,1fr)]">
        {form}
        <div className={`${pane === 'preview' ? '' : 'hidden lg:block'} lg:sticky lg:top-[7.5rem] lg:self-start`}>
          <h2 className="mb-2 text-sm font-bold text-navy">Live Preview</h2>
          <ScaledPaper>{sheet}</ScaledPaper>
        </div>
      </div>

      <CheckoutModal open={checkout !== null} mode={checkout ?? 'pdf'} templateId="invoice" templateTitle="Invoice" usd={0} blanks={0} onClose={() => setCheckout(null)} onApproved={approved} />

      <Modal
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        title="Reset this invoice?"
        size="sm"
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-ghost" onClick={() => setConfirmReset(false)}>Cancel</button>
            <button
              type="button"
              className="btn bg-red-600 text-white hover:bg-red-700"
              onClick={() => {
                setInv(blank(country.code));
                lsRemove(KEYS.invoice);
                setConfirmReset(false);
                setSaved('idle');
              }}
            >
              Yes, reset
            </button>
          </div>
        }
      >
        <p className="text-sm text-slate-700">This clears every field, item and the logo on this invoice. It cannot be undone.</p>
      </Modal>

      {printHost && createPortal(<InvoiceSheet inv={inv} />, printHost)}
    </div>
  );
}
