import { COUNTRIES } from '../data/countries';
import { useApp } from '../context/AppContext';
import { formatLongDate } from '../lib/format';
import { TAG_STYLE } from './Ticker';
import { IconMega } from './Icons';

export default function GulfBoard() {
  const { settings, country, setCountry } = useApp();
  const gulf = COUNTRIES.filter((c) => c.region === 'Middle East (Gulf)');
  const items = settings.ticker.filter((t) => t.tag === 'gulf' || t.tag === 'visa');
  const verified = settings.verifiedAsOf[country.code] ?? settings.verifiedAsOf.ALL;
  return (
    <section className="mb-6 overflow-hidden rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-white shadow-card" aria-label="Gulf visa and rule updates">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 bg-navy px-4 py-3 text-white">
        <h2 className="flex items-center gap-2 text-base font-bold">
          <IconMega className="text-amber-400" /> Gulf Visa &amp; Rule Updates
        </h2>
        <span className="flex items-center gap-2 text-xs text-slate-300">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
          </span>
          Live notice board{verified ? ` · verified ${formatLongDate(verified)}` : ''}
        </span>
      </div>
      <div className="p-4">
        <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Gulf countries">
          {gulf.map((c) => (
            <button
              key={c.code}
              type="button"
              onClick={() => setCountry(c.code)}
              aria-pressed={c.code === country.code}
              className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                c.code === country.code ? 'border-brand bg-brand text-white' : 'border-slate-200 bg-white text-slate-700 hover:border-brand/50'
              }`}
            >
              <span className="text-base leading-none">{c.flag}</span>
              {c.name}
            </button>
          ))}
        </div>
        {items.length === 0 ? (
          <p className="text-sm text-slate-500">No notices right now.</p>
        ) : (
          <ul className="space-y-2">
            {items.map((it) => (
              <li key={it.id} className="flex items-start gap-3 rounded-lg bg-white px-3 py-2.5 text-[13px] leading-relaxed text-slate-700 shadow-sm ring-1 ring-slate-100">
                <span className={`chip mt-0.5 shrink-0 text-[10px] uppercase ${TAG_STYLE[it.tag].cls}`}>{TAG_STYLE[it.tag].label}</span>
                <span>{it.text}</span>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-xs text-slate-500">
          Selected: {country.flag} {country.name}. Notices are managed by the site owner and are guidance only; always confirm with the official authority.
        </p>
      </div>
    </section>
  );
}
