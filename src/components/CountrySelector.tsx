import { useEffect, useMemo, useRef, useState } from 'react';
import { COUNTRIES, REGION_ORDER } from '../data/countries';
import { useApp } from '../context/AppContext';
import { IconChevron, IconSearch } from './Icons';
import Modal from './Modal';

export default function CountrySelector() {
  const { country, setCountry, toast } = useApp();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQ('');
      const t = window.setTimeout(() => inputRef.current?.focus(), 80);
      return () => window.clearTimeout(t);
    }
  }, [open]);

  const groups = useMemo(() => {
    const s = q.trim().toLowerCase();
    const list = s
      ? COUNTRIES.filter((c) => `${c.name} ${c.code} ${c.currency} ${c.symbol}`.toLowerCase().includes(s))
      : COUNTRIES;
    return REGION_ORDER.map((r) => ({ region: r, items: list.filter((c) => c.region === r) })).filter((g) => g.items.length);
  }, [q]);

  const pick = (code: string, name: string) => {
    setCountry(code);
    setOpen(false);
    toast(`Country set to ${name}. Prices, legal clauses and guides updated.`, 'info');
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-label={`Selected country: ${country.name}. Change country`}
        className="flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-left text-white transition hover:bg-white/20"
      >
        <span className="text-2xl leading-none">{country.flag}</span>
        <span className="hidden min-w-0 sm:block">
          <span className="block max-w-[11rem] truncate text-sm font-semibold leading-tight">{country.name}</span>
          <span className="block text-[11px] leading-tight text-emerald-300">
            {country.currency} {country.symbol !== country.currency ? country.symbol : ''}
          </span>
        </span>
        <span className="hidden text-xs font-bold min-[390px]:inline sm:hidden">{country.currency}</span>
        <IconChevron width={16} height={16} className="opacity-70" />
      </button>

      <Modal open={open} onClose={() => setOpen(false)} title="Choose your country" size="lg">
        <p className="mb-3 text-sm text-slate-600">
          Prices, legal wording (governing law, courts, stamp duty and privacy notes) and the “Most Required Documents” guide adapt instantly.
        </p>
        <div className="relative mb-4">
          <IconSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search country or currency (e.g. India, AED, euro)…"
            className="input pl-10"
            aria-label="Search countries"
          />
        </div>
        {groups.length === 0 && <p className="py-8 text-center text-sm text-slate-500">No country matches “{q}”.</p>}
        {groups.map((g) => (
          <section key={g.region} className="mb-5">
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">{g.region}</h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {g.items.map((c) => {
                const active = c.code === country.code;
                return (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => pick(c.code, c.name)}
                    aria-pressed={active}
                    className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition ${
                      active ? 'border-brand bg-emerald-50 ring-2 ring-brand/30' : 'border-slate-200 bg-white hover:border-brand/60 hover:bg-slate-50'
                    }`}
                  >
                    <span className="text-2xl leading-none">{c.flag}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-navy">{c.name}</span>
                      <span className="block text-xs text-slate-500">
                        {c.currency}
                        {c.symbol !== c.currency ? ` · ${c.symbol}` : ''}
                      </span>
                    </span>
                    {active && <span className="chip bg-brand text-white">Selected</span>}
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </Modal>
    </>
  );
}
