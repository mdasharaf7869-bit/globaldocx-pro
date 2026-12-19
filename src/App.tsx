import { useEffect, useMemo, useState } from 'react';
import { ALL_TEMPLATES, TEMPLATE_MAP, templatesByCategory } from './data';
import { CATEGORIES, CATEGORY_MAP } from './data/categories';
import { useApp } from './context/AppContext';
import { useRoute } from './lib/route';
import type { Route } from './lib/route';
import { INVOICE_HIT, searchTemplates } from './lib/search';
import Header from './components/Header';
import SearchBar from './components/SearchBar';
import CategoryTabs from './components/CategoryTabs';
import DisclaimerBanner from './components/DisclaimerBanner';
import TemplateCard from './components/TemplateCard';
import GuidePanel from './components/GuidePanel';
import GulfBoard from './components/GulfBoard';
import Footer from './components/Footer';
import LegalModal from './components/LegalModal';
import AdminModal from './components/AdminModal';
import ToastHost from './components/ToastHost';
import { InstallBanner } from './components/InstallApp';
import DocStudio from './components/DocStudio';
import InvoiceStudio from './components/InvoiceStudio';
import { effectiveUSD } from './lib/pricing';
import type { CategoryId } from './data/types';

export default function App() {
  const { country, settings, setAdminOpen } = useApp();
  const [route, go] = useRoute();
  const [query, setQuery] = useState('');

  const openId = (id: string) => {
    setQuery('');
    go(id === 'invoice' ? { name: 'category', id: 'invoice' } : { name: 'doc', id });
  };
  const goHome = () => {
    setQuery('');
    go({ name: 'home' });
  };
  const goCat = (id: CategoryId) => {
    setQuery('');
    go({ name: 'category', id });
  };

  // #/admin opens the admin sign-in (the real protection is Supabase Auth + RLS, not the URL)
  useEffect(() => {
    const check = () => {
      if (window.location.hash === '#/admin') {
        setAdminOpen(true);
        window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}#/`);
      }
    };
    check();
    window.addEventListener('hashchange', check);
    return () => window.removeEventListener('hashchange', check);
  }, [setAdminOpen]);

  const hits = useMemo(() => searchTemplates(query), [query]);
  const searching = query.trim().length >= 2;

  useEffect(() => {
    const t = route.name === 'doc' ? TEMPLATE_MAP[route.id]?.title : route.name === 'category' ? CATEGORY_MAP[route.id].label : null;
    document.title = t ? `${t} — GlobalDocx Pro` : 'GlobalDocx Pro — Automated Global Document Drafting';
  }, [route]);

  const inStudio = route.name === 'doc' || (route.name === 'category' && route.id === 'invoice');
  const active: CategoryId | 'home' | null = route.name === 'home' ? 'home' : route.name === 'category' ? route.id : TEMPLATE_MAP[route.id]?.category ?? null;

  const backTarget = (r: Route): (() => void) => {
    if (r.name === 'doc') return () => go({ name: 'category', id: TEMPLATE_MAP[r.id].category });
    return goHome;
  };

  let content: React.ReactNode;
  if (searching) {
    content = (
      <div className="mx-auto max-w-7xl px-4 py-6">
        <h1 className="mb-1 text-xl font-extrabold text-navy">Search results</h1>
        <p className="mb-4 text-sm text-slate-600">
          {hits.length} document{hits.length === 1 ? '' : 's'} for “{query.trim()}” — prices shown for {country.flag} {country.name}.
        </p>
        {hits.length === 0 ? (
          <div className="card p-8 text-center text-slate-600">
            <p className="text-lg font-semibold text-navy">No documents found</p>
            <p className="mt-1 text-sm">Try a simpler word such as “lease”, “loan”, “visa”, “affidavit” or “NOC”.</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {hits.map((h) => (
              <TemplateCard key={h.id} {...h} showCategory onOpen={openId} />
            ))}
          </div>
        )}
      </div>
    );
  } else if (route.name === 'doc') {
    const t = TEMPLATE_MAP[route.id];
    content = <DocStudio key={t.id} template={t} onBack={backTarget(route)} />;
  } else if (route.name === 'category' && route.id === 'invoice') {
    content = <InvoiceStudio onBack={goHome} />;
  } else if (route.name === 'category') {
    const cat = CATEGORY_MAP[route.id];
    const list = templatesByCategory(route.id);
    const freeCount = list.filter((t) => effectiveUSD(t, settings) <= 0).length;
    content = (
      <div className="mx-auto max-w-7xl px-4 py-6">
        <div className="mb-5">
          <h1 className="flex items-center gap-2 text-2xl font-extrabold text-navy">
            <span>{cat.emoji}</span> {cat.label}
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-slate-600">{cat.blurb}</p>
          <p className="mt-2 text-xs font-semibold text-slate-500">
            {list.length} templates{freeCount ? ` · ${freeCount} free` : ''}
          </p>
        </div>
        {route.id === 'gulf' && <GulfBoard />}
        <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="grid content-start gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {list.map((t) => (
              <TemplateCard key={t.id} {...t} onOpen={openId} />
            ))}
          </div>
          <GuidePanel onOpen={openId} />
        </div>
      </div>
    );
  } else {
    const free = ALL_TEMPLATES.filter((t) => effectiveUSD(t, settings) <= 0).length;
    content = (
      <div className="mx-auto max-w-7xl px-4 py-6">
        <section className="mb-8 overflow-hidden rounded-2xl bg-navy px-6 py-8 text-white shadow-paper sm:px-10 sm:py-10">
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-emerald-400">Automated global document drafting</p>
          <h1 className="max-w-3xl text-3xl font-extrabold leading-tight sm:text-4xl">
            Professional legal-style documents for <span className="text-emerald-400">50 countries</span>, ready in minutes.
          </h1>
          <p className="mt-3 max-w-2xl text-slate-300">
            Fill a simple form, edit anything in the live preview, delete clauses you do not need and download a clean PDF. Wording adapts automatically to {country.flag} {country.name}.
          </p>
          <div className="mt-5 flex flex-wrap gap-2 text-sm">
            {[`🌍 50 countries`, `📄 ${ALL_TEMPLATES.length + 1} templates`, `🆓 ${free + 1} free`, '🔒 Your text stays in your browser', '⚡ Instant PDF & print'].map((x) => (
              <span key={x} className="rounded-full bg-white/10 px-3 py-1.5 font-medium">
                {x}
              </span>
            ))}
          </div>
        </section>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div>
            <h2 className="mb-3 text-lg font-extrabold text-navy">Browse by category</h2>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {CATEGORIES.map((c) => {
                const n = c.id === 'invoice' ? 1 : templatesByCategory(c.id).length;
                return (
                  <button key={c.id} type="button" onClick={() => goCat(c.id)} className="card group flex flex-col p-5 text-left transition hover:-translate-y-0.5 hover:border-brand/50 hover:shadow-paper">
                    <span className="mb-3 grid h-12 w-12 place-items-center rounded-xl bg-emerald-50 text-2xl">{c.emoji}</span>
                    <span className="text-[15px] font-bold leading-snug text-navy">{c.label}</span>
                    <span className="mt-1 flex-1 text-[13px] leading-relaxed text-slate-600">{c.blurb}</span>
                    <span className="mt-3 text-sm font-semibold text-brand group-hover:underline">
                      {n} {n === 1 ? 'tool' : 'templates'} →
                    </span>
                  </button>
                );
              })}
            </div>
            <h2 className="mb-3 mt-8 text-lg font-extrabold text-navy">Free to use</h2>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <TemplateCard {...INVOICE_HIT} onOpen={openId} showCategory />
              {ALL_TEMPLATES.filter((t) => effectiveUSD(t, settings) <= 0)
                .slice(0, 5)
                .map((t) => (
                  <TemplateCard key={t.id} {...t} onOpen={openId} showCategory />
                ))}
            </div>
          </div>
          <GuidePanel onOpen={openId} />
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Header onHome={goHome} onInvoice={() => openId('invoice')} />
      <SearchBar value={query} onChange={setQuery} />
      <CategoryTabs active={searching || inStudio ? (searching ? null : active) : active} onHome={goHome} onPick={goCat} />
      <DisclaimerBanner />
      <main className="flex-1" id="main">
        {content}
      </main>
      <Footer />
      <LegalModal />
      <AdminModal />
      <InstallBanner />
      <ToastHost />
    </div>
  );
}
