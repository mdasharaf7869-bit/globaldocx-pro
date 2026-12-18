import { CATEGORIES } from '../data/categories';
import type { CategoryId } from '../data/types';

interface Props {
  active: CategoryId | 'home' | null;
  onHome: () => void;
  onPick: (id: CategoryId) => void;
}

export default function CategoryTabs({ active, onHome, onPick }: Props) {
  const tab = (isActive: boolean) =>
    `shrink-0 whitespace-nowrap rounded-full border px-3.5 py-2 text-sm font-semibold transition ${
      isActive ? 'border-brand bg-brand text-white shadow-sm' : 'border-slate-200 bg-white text-slate-700 hover:border-brand/50 hover:text-brand'
    }`;
  return (
    <nav aria-label="Document categories" className="border-b border-slate-200 bg-slate-50">
      <div className="mx-auto max-w-7xl">
        <div className="scrollbar-none flex gap-2 overflow-x-auto px-4 py-3" role="tablist">
          <button type="button" role="tab" aria-selected={active === 'home'} className={tab(active === 'home')} onClick={onHome}>
            🌍 Overview
          </button>
          {CATEGORIES.map((c) => (
            <button key={c.id} type="button" role="tab" aria-selected={active === c.id} className={tab(active === c.id)} onClick={() => onPick(c.id)}>
              <span className="mr-1">{c.emoji}</span>
              {c.short}
            </button>
          ))}
        </div>
      </div>
    </nav>
  );
}
