import { useApp } from '../context/AppContext';
import type { TickerTag } from '../lib/settings';

export const TAG_STYLE: Record<TickerTag, { label: string; cls: string }> = {
  general: { label: 'Update', cls: 'bg-slate-600 text-white' },
  gulf: { label: 'Gulf', cls: 'bg-amber-500 text-navy' },
  oil: { label: 'Oil & Gas', cls: 'bg-orange-500 text-white' },
  tax: { label: 'Stamp / Tax', cls: 'bg-sky-500 text-white' },
  visa: { label: 'Visa', cls: 'bg-violet-500 text-white' },
};

export default function Ticker() {
  const { settings } = useApp();
  const items = settings.ticker;
  if (!items.length) return null;
  const chars = items.reduce((n, i) => n + i.text.length, 0);
  const seconds = Math.max(30, Math.round(chars * 0.22));
  const row = (suffix: string) =>
    items.map((it) => (
      <span key={it.id + suffix} className="mx-6 inline-flex items-center gap-2 text-[13px] text-slate-100">
        <span className={`chip !py-0 text-[10px] uppercase tracking-wide ${TAG_STYLE[it.tag].cls}`}>{TAG_STYLE[it.tag].label}</span>
        {it.text}
      </span>
    ));
  return (
    <div className="overflow-hidden bg-black/90 py-1.5" role="region" aria-label="Latest updates">
      <div className="group flex">
        <div className="ticker-track animate-marquee group-hover:[animation-play-state:paused]" style={{ animationDuration: `${seconds}s` }}>
          <div className="flex shrink-0">{row('a')}</div>
          <div className="flex shrink-0" aria-hidden="true">{row('b')}</div>
        </div>
      </div>
    </div>
  );
}
