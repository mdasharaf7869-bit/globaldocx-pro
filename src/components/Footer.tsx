import { BRAND, DISCLAIMER_TEXT } from '../config/brand';
import { useApp } from '../context/AppContext';

export default function Footer() {
  const { openLegal, setAdminOpen, country, settings, ratesSource, ratesAt } = useApp();
  const name = settings.businessName || BRAND.name;
  return (
    <footer className="mt-16 bg-navy pb-[env(safe-area-inset-bottom)] text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-10">
        <div className="grid gap-8 md:grid-cols-3">
          <div>
            <p className="text-lg font-extrabold text-white">
              GlobalDocx <span className="text-emerald-400">Pro</span>
            </p>
            <p className="mt-1 text-sm text-slate-400">{BRAND.tagline}. 50 countries, 76 templates, instant PDF.</p>
            <p className="mt-3 text-sm">
              Showing prices and legal wording for <span className="font-semibold text-white">{country.flag} {country.name}</span>.
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Prices converted from USD at {ratesSource === 'fallback' ? 'indicative' : 'live market'} rates{ratesAt && ratesSource !== 'fallback' ? ` (updated ${new Date(ratesAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })})` : ''}.
            </p>
          </div>
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">Legal</p>
            <ul className="space-y-1.5 text-sm">
              <li><button type="button" className="hover:text-white hover:underline" onClick={() => openLegal('disclaimer')}>Legal Disclaimer</button></li>
              <li><button type="button" className="hover:text-white hover:underline" onClick={() => openLegal('privacy')}>Privacy Policy</button></li>
              <li><button type="button" className="hover:text-white hover:underline" onClick={() => openLegal('terms')}>Terms &amp; Refund Policy</button></li>
            </ul>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-xs leading-relaxed text-slate-300">{DISCLAIMER_TEXT}</div>
        </div>
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5 text-xs text-slate-400">
          <p>
            © {new Date().getFullYear()} {name}. All rights reserved. Flag artwork: Twemoji (CC-BY 4.0).
          </p>
          <button type="button" onClick={() => setAdminOpen(true)} className="-m-2 p-2 text-slate-500 transition hover:text-slate-300" aria-label="Admin login">
            Admin
          </button>
        </div>
      </div>
    </footer>
  );
}
