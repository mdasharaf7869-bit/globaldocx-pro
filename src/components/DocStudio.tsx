import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { TemplateDef, FieldDef } from '../data/types';
import { CATEGORY_MAP } from '../data/categories';
import { useApp } from '../context/AppContext';
import { KEYS, lsGet, lsRemove, lsSet } from '../lib/storage';
import { blockLabel, defaultInsertAfter, emptyDocState, KIND_LABEL, renderDoc, sampleValues } from '../lib/engine';
import type { BlockEdit, DocState } from '../lib/engine';
import { effectiveUSD, priceText } from '../lib/pricing';
import { renderToPdf, PAGE_W_PX } from '../lib/pdf';
import { slugFile, uid } from '../lib/format';
import DocSheet from './DocSheet';
import CheckoutModal from './CheckoutModal';
import Modal from './Modal';
import { IconBack, IconDownload, IconLock, IconPlus, IconPrint, IconReset, IconSparkle, IconTrash, IconUndo } from './Icons';

function loadState(id: string): DocState {
  const s = lsGet<Partial<DocState> | null>(KEYS.draft(id), null);
  const e = emptyDocState();
  if (!s || typeof s !== 'object') return e;
  return {
    values: s.values && typeof s.values === 'object' ? s.values : e.values,
    edits: s.edits && typeof s.edits === 'object' ? s.edits : e.edits,
    deleted: Array.isArray(s.deleted) ? s.deleted : e.deleted,
    added: Array.isArray(s.added) ? s.added : e.added,
    stampSpace: !!s.stampSpace,
    updatedAt: typeof s.updatedAt === 'number' ? s.updatedAt : e.updatedAt,
  };
}

function FieldInput({ f, value, onChange }: { f: FieldDef; value: string; onChange: (v: string) => void }) {
  const id = `f_${f.key}`;
  const common = { id, value, className: 'input' };
  switch (f.type) {
    case 'textarea':
      return <textarea {...common} rows={3} placeholder={f.placeholder} onChange={(e) => onChange(e.target.value)} />;
    case 'select':
      return (
        <select {...common} onChange={(e) => onChange(e.target.value)}>
          <option value="">Select…</option>
          {f.options?.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      );
    case 'date':
      return <input {...common} type="date" onChange={(e) => onChange(e.target.value)} />;
    case 'number':
      return <input {...common} type="number" inputMode="decimal" min="0" step="any" placeholder={f.placeholder} onChange={(e) => onChange(e.target.value)} />;
    case 'email':
      return <input {...common} type="email" inputMode="email" autoComplete="off" placeholder={f.placeholder} onChange={(e) => onChange(e.target.value)} />;
    case 'tel':
      return <input {...common} type="tel" inputMode="tel" autoComplete="off" placeholder={f.placeholder} onChange={(e) => onChange(e.target.value)} />;
    default:
      return <input {...common} type="text" autoComplete="off" placeholder={f.placeholder} onChange={(e) => onChange(e.target.value)} />;
  }
}

export default function DocStudio({ template: t, onBack }: { template: TemplateDef; onBack: () => void }) {
  const { country, settings, isUnlocked, toast } = useApp();
  const [state, setState] = useState<DocState>(() => loadState(t.id));
  const [saved, setSaved] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [pane, setPane] = useState<'form' | 'preview'>('form');
  const [checkout, setCheckout] = useState<null | 'pdf' | 'print'>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [busy, setBusy] = useState(false);
  const [showOutline, setShowOutline] = useState(true);
  const first = useRef(true);

  // reload if the user opens a different template
  useEffect(() => {
    setState(loadState(t.id));
    setPane('form');
    first.current = true;
  }, [t.id]);

  // auto-save (debounced)
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setSaved('saving');
    const h = window.setTimeout(() => {
      lsSet(KEYS.draft(t.id), state);
      setSaved('saved');
    }, 450);
    return () => window.clearTimeout(h);
  }, [state, t.id]);

  const patch = useCallback((fn: (s: DocState) => DocState) => setState((s) => ({ ...fn(s), updatedAt: Date.now() })), []);

  const usd = effectiveUSD(t, settings);
  const unlocked = usd <= 0 || isUnlocked(t.id);
  const locked = !unlocked;

  const blocks = useMemo(() => renderDoc(t, state, country), [t, state, country]);
  const finalBlocks = useMemo(() => blocks.filter((b) => !(b.custom && !b.text.trim())), [blocks]);
  const blanks = useMemo(() => t.fields.filter((f) => !(state.values[f.key] ?? '').trim()).length, [t, state.values]);
  const deletedList = useMemo(() => {
    if (!state.deleted.length) return [];
    const all = renderDoc(t, { ...state, deleted: [] }, country);
    return all.filter((b) => state.deleted.includes(b.id));
  }, [t, state, country]);

  /* ---------- anti-copy shortcuts for the locked preview ---------- */
  useEffect(() => {
    if (!locked) return;
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const k = e.key.toLowerCase();
      const inSheet = (e.target as HTMLElement | null)?.closest?.('.doc-sheet');
      if (k === 'u' || k === 's' || k === 'p' || ((k === 'c' || k === 'x') && inSheet)) {
        e.preventDefault();
        if (k !== 'c' && k !== 'x') toast('Unlock this template to download or print it.', 'info');
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [locked, toast]);

  /* ---------- print root (portal) ---------- */
  const [printHost, setPrintHost] = useState<HTMLElement | null>(null);
  useEffect(() => {
    const el = document.createElement('div');
    el.id = 'print-root';
    document.body.appendChild(el);
    setPrintHost(el);
    return () => {
      el.remove();
    };
  }, []);

  /* ---------- editing helpers ---------- */
  const setValue = (key: string, v: string) => patch((s) => ({ ...s, values: { ...s.values, [key]: v } }));
  const edit = (id: string, e: BlockEdit) => patch((s) => ({ ...s, edits: { ...s.edits, [id]: { ...s.edits[id], ...e } } }));
  const restoreBlock = (id: string) =>
    patch((s) => {
      const edits = { ...s.edits };
      delete edits[id];
      return { ...s, edits };
    });
  const deleteBlock = (id: string) =>
    patch((s) => {
      const edits = { ...s.edits };
      delete edits[id];
      if (s.added.some((a) => a.id === id)) return { ...s, edits, added: s.added.filter((a) => a.id !== id) };
      return { ...s, edits, deleted: s.deleted.includes(id) ? s.deleted : [...s.deleted, id] };
    });
  const restoreDeleted = (id?: string) => patch((s) => ({ ...s, deleted: id ? s.deleted.filter((d) => d !== id) : [] }));
  const addAfter = (after: string) =>
    patch((s) => ({ ...s, added: [{ id: uid('c'), after, kind: 'para', text: '' }, ...s.added] }));
  const addCustom = () => {
    patch((s) => {
      const after = defaultInsertAfter(t, s);
      return { ...s, added: [...s.added, { id: uid('c'), after, kind: 'para', text: '' }] };
    });
    setPane('preview');
    toast('Paragraph added. Click it in the preview and type your text.', 'info');
  };
  const fillSample = () => {
    patch((s) => ({ ...s, values: sampleValues(t) }));
    toast('Sample data filled in.', 'info');
  };
  const reset = () => {
    setState(emptyDocState());
    lsRemove(KEYS.draft(t.id));
    setConfirmReset(false);
    setSaved('idle');
    toast('Document reset.', 'info');
  };

  /* ---------- export ---------- */
  const sheet = (interactive: boolean) => <DocSheet blocks={finalBlocks} stampSpace={state.stampSpace} interactive={interactive} />;
  const fileName = `${slugFile(t.title)}-${country.code}`;

  const runApproved = async () => {
    const mode = checkout;
    setCheckout(null);
    if (!mode) return;
    if (mode === 'print') {
      window.setTimeout(() => window.print(), 150);
      return;
    }
    setBusy(true);
    try {
      await renderToPdf(sheet(false), { filename: fileName, title: t.title });
      toast('PDF downloaded.');
    } catch (err) {
      console.error(err);
      toast('Could not create the PDF. Try Print and choose “Save as PDF”.', 'err');
    } finally {
      setBusy(false);
    }
  };

  /* ---------- preview scaling ---------- */
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const paperRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(1);
  const [paperH, setPaperH] = useState(1123);
  useEffect(() => {
    const w = wrapRef.current;
    const p = paperRef.current;
    if (!w || !p) return;
    const measure = () => {
      setScale(Math.min(1, (w.clientWidth - 2) / PAGE_W_PX));
      setPaperH(p.offsetHeight);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(w);
    ro.observe(p);
    return () => ro.disconnect();
  }, [pane]);

  /* ---------- form groups ---------- */
  const groups: { name: string; fields: FieldDef[] }[] = [];
  for (const f of t.fields) {
    const name = f.group ?? 'Details';
    const g = groups[groups.length - 1];
    if (g && g.name === name) g.fields.push(f);
    else groups.push({ name, fields: [f] });
  }

  const cat = CATEGORY_MAP[t.category];
  const savedLabel = saved === 'saving' ? 'Saving…' : saved === 'saved' ? 'Draft saved in your browser' : 'Auto-save is on';

  const formPane = (
    <div className={`space-y-4 ${pane === 'form' ? '' : 'hidden lg:block'}`}>
      <div className="card p-4">
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={fillSample} className="btn-ghost !px-3 !py-2.5">
            <IconSparkle width={16} height={16} /> Fill Sample Data
          </button>
          <button type="button" onClick={() => setConfirmReset(true)} className="btn-ghost !px-3 !py-2.5">
            <IconReset width={16} height={16} /> Reset Document
          </button>
        </div>
        <p className="mt-2 text-xs text-slate-500">{savedLabel}</p>
      </div>

      {groups.map((g) => (
        <fieldset key={g.name} className="card p-4">
          <legend className="float-left mb-3 w-full text-sm font-bold text-navy">{g.name}</legend>
          <div className="clear-both space-y-3">
            {g.fields.map((f) => (
              <div key={f.key}>
                <label htmlFor={`f_${f.key}`} className="label">
                  {f.label}
                </label>
                <FieldInput f={f} value={state.values[f.key] ?? ''} onChange={(v) => setValue(f.key, v)} />
              </div>
            ))}
          </div>
        </fieldset>
      ))}

      <div className="card p-4">
        <label className="flex cursor-pointer items-start gap-3 text-sm">
          <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-emerald-600" checked={state.stampSpace} onChange={(e) => patch((s) => ({ ...s, stampSpace: e.target.checked }))} />
          <span>
            <span className="font-semibold text-navy">Leave top space for Stamp Paper / Letterhead</span>
            <span className="block text-xs text-slate-500">Adds a blank 5 cm area at the top of page 1 so you can print on stamp paper or company letterhead.</span>
          </span>
        </label>
      </div>

      <div className="card p-4">
        <button type="button" className="flex w-full items-center justify-between text-left" onClick={() => setShowOutline((v) => !v)} aria-expanded={showOutline}>
          <span className="text-sm font-bold text-navy">Clauses &amp; paragraphs ({blocks.length})</span>
          <span className="text-xs font-semibold text-brand">{showOutline ? 'Hide' : 'Show'}</span>
        </button>
        {showOutline && (
          <>
            <p className="mt-1 text-xs text-slate-500">Delete anything you do not need. You can also click any text in the preview to edit it.</p>
            <ul className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-200">
              {blocks.map((b) => (
                <li key={b.id} className="flex items-center gap-2 px-3 py-2">
                  <span className="w-[4.6rem] shrink-0 text-[10px] font-bold uppercase tracking-wide text-slate-400">{b.kind === 'clause' ? `Clause ${b.number}` : KIND_LABEL[b.kind]}</span>
                  <span className="min-w-0 flex-1 truncate text-[13px] text-slate-700">{blockLabel(b)}</span>
                  {b.edited && (
                    <button type="button" title="Restore original wording" aria-label="Restore original wording" onClick={() => restoreBlock(b.id)} className="grid h-8 w-8 shrink-0 place-items-center rounded-md text-slate-500 hover:bg-slate-100">
                      <IconUndo width={16} height={16} />
                    </button>
                  )}
                  <button type="button" title="Delete this section" aria-label={`Delete: ${blockLabel(b)}`} onClick={() => deleteBlock(b.id)} className="grid h-8 w-8 shrink-0 place-items-center rounded-md text-red-600 [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11 hover:bg-red-50">
                    <IconTrash width={16} height={16} />
                  </button>
                </li>
              ))}
            </ul>
            <button type="button" onClick={addCustom} className="btn-ghost mt-3 w-full !py-2.5">
              <IconPlus width={16} height={16} /> Add Custom Paragraph
            </button>
            {deletedList.length > 0 && (
              <div className="mt-3 rounded-lg bg-slate-50 p-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-600">Deleted ({deletedList.length})</span>
                  <button type="button" className="text-xs font-semibold text-brand underline" onClick={() => restoreDeleted()}>
                    Restore all
                  </button>
                </div>
                <ul className="space-y-1">
                  {deletedList.map((b) => (
                    <li key={b.id} className="flex items-center gap-2 text-xs text-slate-600">
                      <span className="min-w-0 flex-1 truncate line-through">{blockLabel(b)}</span>
                      <button type="button" className="shrink-0 font-semibold text-brand underline" onClick={() => restoreDeleted(b.id)}>
                        Restore
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );

  const previewPane = (
    <div className={`${pane === 'preview' ? '' : 'hidden lg:block'} lg:sticky lg:top-[7.5rem] lg:self-start`}>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-navy">Live Preview</h2>
        <span className="text-xs text-slate-500">
          {locked ? (
            <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
              <IconLock width={13} height={13} /> Copy protected until unlocked
            </span>
          ) : (
            'Click any text to edit · hover a section for 🗑️ / +'
          )}
        </span>
      </div>
      <div ref={wrapRef} className="overflow-hidden rounded-xl bg-slate-200/70 p-0 lg:max-h-[calc(100vh-10rem)] lg:overflow-y-auto" style={{ padding: 0 }}>
        <div style={{ height: paperH * scale, width: PAGE_W_PX * scale }} className="mx-auto">
          <div ref={paperRef} style={{ width: PAGE_W_PX, transform: `scale(${scale})`, transformOrigin: 'top left', padding: '64px 0 72px' }} className="bg-white shadow-paper">
            <DocSheet blocks={blocks} stampSpace={state.stampSpace} interactive locked={locked} onEdit={edit} onDelete={deleteBlock} onAddAfter={addAfter} onRestore={restoreBlock} />
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-5">
      <button type="button" onClick={onBack} className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-brand">
        <IconBack width={16} height={16} /> Back to {cat.label}
      </button>

      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="flex flex-wrap items-center gap-2 text-xl font-extrabold text-navy sm:text-2xl">
            <span>{cat.emoji}</span> {t.title}
            {usd <= 0 ? (
              <span className="chip bg-emerald-100 text-emerald-800">FREE</span>
            ) : unlocked ? (
              <span className="chip bg-emerald-100 text-emerald-800">Unlocked</span>
            ) : (
              <span className="chip bg-navy text-white">{priceText(usd, country)}</span>
            )}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">{t.description}</p>
        </div>
        <div className="flex w-full gap-2 sm:w-auto">
          <button type="button" disabled={busy} onClick={() => setCheckout('pdf')} className="btn-primary flex-1 sm:flex-none">
            <IconDownload width={17} height={17} /> {busy ? 'Creating PDF…' : unlocked ? 'Download PDF' : 'Unlock & Download'}
          </button>
          <button type="button" onClick={() => setCheckout('print')} className="btn-dark flex-1 sm:flex-none">
            <IconPrint width={17} height={17} /> Print
          </button>
        </div>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-slate-200 p-1 lg:hidden" role="tablist" aria-label="Editor view">
        {(['form', 'preview'] as const).map((p) => (
          <button key={p} type="button" role="tab" aria-selected={pane === p} onClick={() => setPane(p)} className={`rounded-lg py-2 text-sm font-semibold transition ${pane === p ? 'bg-white text-navy shadow' : 'text-slate-600'}`}>
            {p === 'form' ? 'Edit Form' : 'Live Preview'}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(320px,400px)_minmax(0,1fr)]">
        {formPane}
        {previewPane}
      </div>

      <CheckoutModal
        open={checkout !== null}
        mode={checkout ?? 'pdf'}
        templateId={t.id}
        templateTitle={t.title}
        usd={usd}
        blanks={blanks}
        onClose={() => setCheckout(null)}
        onApproved={runApproved}
      />

      <Modal
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        title="Reset this document?"
        size="sm"
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-ghost" onClick={() => setConfirmReset(false)}>
              Cancel
            </button>
            <button type="button" className="btn bg-red-600 text-white hover:bg-red-700" onClick={reset}>
              Yes, reset
            </button>
          </div>
        }
      >
        <p className="text-sm text-slate-700">This clears the form, restores every deleted or edited clause and removes custom paragraphs for this template. This cannot be undone.</p>
      </Modal>

      {printHost && unlocked && createPortal(sheet(false), printHost)}
    </div>
  );
}
