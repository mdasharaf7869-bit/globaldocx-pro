import { IconClose, IconSearch } from './Icons';

interface Props {
  value: string;
  onChange: (v: string) => void;
}

export default function SearchBar({ value, onChange }: Props) {
  return (
    <div className="border-b border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-3">
        <div className="relative">
          <IconSearch className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" width={20} height={20} />
          <input
            type="search"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Search any document — e.g. rent agreement, NDA, visa letter, power of attorney…"
            aria-label="Search documents across all categories"
            className="w-full rounded-xl border border-slate-300 bg-slate-50 py-3 pl-12 pr-11 text-[15px] text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-brand focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/25 [&::-webkit-search-cancel-button]:hidden"
          />
          {value && (
            <button type="button" onClick={() => onChange('')} aria-label="Clear search" className="absolute right-3 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full text-slate-500 hover:bg-slate-200">
              <IconClose width={16} height={16} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
