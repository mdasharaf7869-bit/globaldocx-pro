import { useState } from 'react';
import { TEMPLATE_MAP } from '../data';
import { CATEGORY_MAP } from '../data/categories';
import { useApp } from '../context/AppContext';
import { effectiveUSD, priceText } from '../lib/pricing';
import { formatLongDate } from '../lib/format';
import { IconChevron, IconCheck } from './Icons';

export function VerifiedBadge({ code }: { code: string }) {
  const { settings } = useApp();
  const d = settings.verifiedAsOf[code] ?? settings.verifiedAsOf.ALL;
  if (!d) return null;
  return (
    <span className="chip gap-1 bg-emerald-100 text-emerald-800">
      <IconCheck width={12} height={12} /> Rules verified as of {formatLongDate(d)}
    </span>
  );
}

export default function GuidePanel({ onOpen }: { onOpen: (id: string) => void }) {
  const { country, settings } = useApp();
  const [notesOpen, setNotesOpen] = useState(true);
  const extra = settings.countryNotes[country.code];
  return (
    <aside className="space-y-4" aria-label={`Guide for ${country.name}`}>
      <section className="card overflow-hidden">
        <div className="bg-navy px-4 py-3 text-white">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">Country guide</p>
          <h2 className="mt-0.5 flex items-center gap-2 text-base font-bold leading-snug">
            <span className="text-2xl">{country.flag}</span> Most Required Documents in {country.name}
          </h2>
        </div>
        <ol className="divide-y divide-slate-100">
          {country.topDocs.map((id, i) => {
            const t = TEMPLATE_MAP[id];
            if (!t) return null;
            const usd = effectiveUSD(t, settings);
            return (
              <li key={id}>
                <button type="button" onClick={() => onOpen(id)} className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-emerald-50/60">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-800">{i + 1}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-navy">{t.title}</span>
                    <span className="block text-xs text-slate-500">{CATEGORY_MAP[t.category].short}</span>
                  </span>
                  <span className={`chip ${usd <= 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700'}`}>{priceText(usd, country)}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="card">
        <button type="button" onClick={() => setNotesOpen((v) => !v)} aria-expanded={notesOpen} className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left">
          <span className="text-sm font-bold text-navy">⚖️ Legal notes — {country.name}</span>
          <IconChevron className={`transition ${notesOpen ? 'rotate-180' : ''}`} />
        </button>
        {notesOpen && (
          <div className="space-y-3 border-t border-slate-100 px-4 py-3 text-[13px] leading-relaxed text-slate-700">
            <VerifiedBadge code={country.code} />
            <p>
              <strong className="text-navy">Governing law used in drafts:</strong> {country.law}.
            </p>
            <p>
              <strong className="text-navy">Stamp duty &amp; notarization:</strong> {country.stampNote}
            </p>
            <p>
              <strong className="text-navy">Local terms:</strong> sworn statement = {country.terms.affidavit}; tenancy = {country.terms.lease}; lawyer = {country.terms.lawyer}; notary = {country.terms.notary}.
            </p>
            <p>
              <strong className="text-navy">Data privacy:</strong> {country.privacyLaw}.
            </p>
            {extra && (
              <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-amber-900">
                <strong>Update:</strong> {extra}
              </p>
            )}
          </div>
        )}
      </section>
    </aside>
  );
}
