import { CATEGORY_MAP } from '../data/categories';
import type { CategoryId } from '../data/types';
import { useApp } from '../context/AppContext';
import { effectiveUSD, priceText } from '../lib/pricing';

interface Props {
  id: string;
  title: string;
  description: string;
  category: CategoryId;
  priceUSD: number;
  onOpen: (id: string) => void;
  showCategory?: boolean;
}

export default function TemplateCard({ id, title, description, category, priceUSD, onOpen, showCategory }: Props) {
  const { country, settings, isUnlocked } = useApp();
  const usd = id === 'invoice' ? 0 : effectiveUSD({ id, priceUSD }, settings);
  const free = usd <= 0;
  const owned = !free && isUnlocked(id);
  const cat = CATEGORY_MAP[category];
  return (
    <button
      type="button"
      onClick={() => onOpen(id)}
      className="card group flex h-full flex-col p-4 text-left transition hover:-translate-y-0.5 hover:border-brand/50 hover:shadow-paper"
    >
      <div className="mb-2 flex items-start justify-between gap-2">
        <span className="grid h-10 w-10 place-items-center rounded-lg bg-emerald-50 text-xl">{cat.emoji}</span>
        {free ? (
          <span className="chip bg-emerald-100 text-emerald-800">FREE</span>
        ) : owned ? (
          <span className="chip bg-emerald-100 text-emerald-800">Unlocked</span>
        ) : (
          <span className="chip bg-navy text-white">{priceText(usd, country)}</span>
        )}
      </div>
      <h3 className="text-[15px] font-bold leading-snug text-navy">{title}</h3>
      {showCategory && <p className="mt-0.5 text-[11px] font-semibold uppercase tracking-wide text-brand">{cat.short}</p>}
      <p className="mt-1 line-clamp-2 flex-1 text-[13px] leading-relaxed text-slate-600">{description}</p>
      <span className="mt-3 text-sm font-semibold text-brand group-hover:underline">Create document →</span>
    </button>
  );
}
