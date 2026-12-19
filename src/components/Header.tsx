import { BRAND } from '../config/brand';
import { useApp } from '../context/AppContext';
import CountrySelector from './CountrySelector';
import Ticker from './Ticker';
import { InstallButton } from './InstallApp';

interface Props {
  onHome: () => void;
  onInvoice: () => void;
}

export default function Header({ onHome, onInvoice }: Props) {
  const { logoSrc } = useApp();
  return (
    <div className="sticky top-0 z-50 no-print-hide">
      <Ticker />
      <header className="bg-navy text-white shadow-lg">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-3 py-2.5 sm:px-4 sm:py-3">
          <a
            href="#/"
            onClick={(e) => {
              e.preventDefault();
              onHome();
            }}
            className="flex min-w-0 items-center gap-2.5 sm:gap-3"
            aria-label={`${BRAND.name} home`}
          >
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white p-1 shadow-inner">
              <img src={logoSrc} alt={`${BRAND.name} logo`} className="h-full w-full object-contain" width={44} height={44} />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-base font-extrabold leading-tight sm:text-lg tracking-tight">
                GlobalDocx <span className="text-emerald-400">Pro</span>
              </span>
              <span className="hidden truncate text-[11px] font-medium uppercase tracking-[0.14em] text-slate-300 sm:block">{BRAND.tagline}</span>
            </span>
          </a>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button type="button" onClick={onInvoice} className="hidden rounded-lg border border-emerald-400/40 px-3 py-2 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-400/10 md:block">
              🧾 Free Invoice
            </button>
            <InstallButton />
            <CountrySelector />
          </div>
        </div>
      </header>
    </div>
  );
}
