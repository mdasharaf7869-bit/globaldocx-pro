import type { BlockDef, BlockKind, Country, TemplateDef } from '../data/types';
import { BLANK, formatLongDate, formatNumberValue } from './format';

export interface BlockEdit {
  text?: string;
  lead?: string;
  text2?: string;
}

export interface AddedBlock {
  id: string;
  /** id of the block this one follows, or '__start' */
  after: string;
  kind: BlockKind;
  text: string;
}

export interface DocState {
  values: Record<string, string>;
  edits: Record<string, BlockEdit>;
  deleted: string[];
  added: AddedBlock[];
  stampSpace: boolean;
  updatedAt: number;
}

export interface RenderedBlock {
  id: string;
  kind: BlockKind;
  lead?: string;
  text: string;
  text2?: string;
  /** clause number (only for kind === 'clause') */
  number?: number;
  edited: boolean;
  custom: boolean;
}

export const emptyDocState = (): DocState => ({
  values: {},
  edits: {},
  deleted: [],
  added: [],
  stampSpace: false,
  updatedAt: Date.now(),
});

export const sampleValues = (t: TemplateDef): Record<string, string> => {
  const v: Record<string, string> = {};
  for (const f of t.fields) v[f.key] = f.sample;
  return v;
};

/** Values and tokens available to a template. */
export function buildContext(t: TemplateDef, values: Record<string, string>, country: Country): Record<string, string> {
  const ctx: Record<string, string> = {};
  for (const f of t.fields) {
    const raw = (values[f.key] ?? '').trim();
    if (!raw) continue;
    if (f.type === 'date') ctx[f.key] = formatLongDate(raw);
    else if (f.type === 'number') ctx[f.key] = formatNumberValue(raw);
    else ctx[f.key] = raw;
  }
  ctx.country = country.name;
  ctx.currency = country.currency;
  ctx.symbol = country.symbol;
  ctx.law = country.law;
  ctx.court = country.court;
  ctx.stamp = usesCountryStampNote(t) ? country.stampNote : genericExecutionNote(country);
  ctx.privacy = country.privacyLaw;
  ctx.affidavit = country.terms.affidavit;
  ctx.lease = country.terms.lease;
  ctx.lawyer = country.terms.lawyer;
  ctx.notary = country.terms.notary;
  ctx.today = formatLongDate(new Date());
  return ctx;
}

/** Documents where the country's stamp-duty / notarization note is directly relevant (deeds, leases, POAs, sworn statements...). */
function usesCountryStampNote(t: TemplateDef): boolean {
  return (
    t.category === 'property' ||
    t.category === 'family' ||
    t.category === 'gulf' ||
    /affidavit|undertaking|poa|nominee|share-transfer|handover|lease|sale|noc/.test(t.id)
  );
}

/** Safe, accurate sentence for every other kind of agreement. */
function genericExecutionNote(country: Country): string {
  return `Before signing, check whether stamp duty, notarization or registration is required for this document in ${country.name}; a local lawyer can confirm.`;
}

const TOKEN_RE = /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g;

const startsWithVowel = (s: string) => /^[aeiouAEIOU]/.test(s.trim());

/** Replace {{tokens}}; empty values become a blank line; fixes "a Advocate" and ".." artifacts. */
export function interpolate(src: string, ctx: Record<string, string>): string {
  let out = '';
  let last = 0;
  TOKEN_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = TOKEN_RE.exec(src))) {
    let before = src.slice(last, m.index);
    const val = ctx[m[1]] && ctx[m[1]].trim() ? ctx[m[1]] : BLANK;
    // a / an agreement
    const art = /(^|[\s(])(a|an|A|An)\s$/.exec(out + before);
    if (art && val !== BLANK) {
      const want = startsWithVowel(val) ? (art[2][0] === 'A' ? 'An' : 'an') : art[2][0] === 'A' ? 'A' : 'a';
      if (art[2] !== want) {
        const joined = out + before;
        const cut = joined.length - art[0].length + art[1].length;
        out = joined.slice(0, cut) + want + ' ';
        before = '';
      }
    }
    out += before + val;
    last = m.index + m[0].length;
    // avoid ".." when a token that ends with "." is followed by "."
    if (val.endsWith('.') && src[last] === '.' && src[last + 1] !== '.') last += 1;
  }
  out += src.slice(last);
  return out;
}

export function baseId(i: number): string {
  return `b${i}`;
}

/** Produce the final list of blocks to display / export. */
export function renderDoc(t: TemplateDef, state: DocState, country: Country): RenderedBlock[] {
  const ctx = buildContext(t, state.values, country);
  const deleted = new Set(state.deleted);
  const out: RenderedBlock[] = [];
  let n = 0;

  const pushAdded = (after: string) => {
    for (const a of state.added) {
      if (a.after !== after) continue;
      const edit = state.edits[a.id];
      out.push({ id: a.id, kind: a.kind, text: edit?.text ?? a.text, edited: false, custom: true });
    }
  };

  pushAdded('__start');
  t.blocks.forEach((b: BlockDef, i) => {
    const id = baseId(i);
    if (!deleted.has(id)) {
      const e = state.edits[id];
      const rb: RenderedBlock = {
        id,
        kind: b.kind,
        lead: e?.lead ?? (b.lead ? interpolate(b.lead, ctx) : undefined),
        text: e?.text ?? interpolate(b.text, ctx),
        text2: e?.text2 ?? (b.text2 ? interpolate(b.text2, ctx) : undefined),
        edited: !!e && (e.text !== undefined || e.lead !== undefined || e.text2 !== undefined),
        custom: false,
      };
      if (rb.kind === 'clause') rb.number = ++n;
      out.push(rb);
    }
    pushAdded(id);
  });
  // number custom clauses too (rare) and keep sequence
  let k = 0;
  for (const b of out) if (b.kind === 'clause') b.number = ++k;
  return out;
}

/** Ordered ids/kinds of everything currently visible (no text rendering needed). */
function visibleOrder(t: TemplateDef, state: DocState): { id: string; kind: BlockKind }[] {
  const deleted = new Set(state.deleted);
  const res: { id: string; kind: BlockKind }[] = [];
  const addedAfter = (after: string) => {
    for (const a of state.added) if (a.after === after) res.push({ id: a.id, kind: a.kind });
  };
  addedAfter('__start');
  t.blocks.forEach((b, i) => {
    const id = baseId(i);
    if (!deleted.has(id)) res.push({ id, kind: b.kind });
    addedAfter(id);
  });
  return res;
}

/** Where should "+ Add Custom Paragraph" insert? Right before the first visible signature block. */
export function defaultInsertAfter(t: TemplateDef, state: DocState): string {
  const vis = visibleOrder(t, state);
  const firstSign = vis.findIndex((b) => b.kind === 'sign');
  if (firstSign > 0) return vis[firstSign - 1].id;
  if (firstSign === 0) return '__start';
  return vis.length ? vis[vis.length - 1].id : '__start';
}

/** Plain-text outline label for the editor's clause manager */
export function blockLabel(b: RenderedBlock): string {
  const raw = `${b.lead ? b.lead + '. ' : ''}${b.text}`.replace(/\s+/g, ' ').trim();
  const body = raw || '(empty paragraph)';
  return body.length > 72 ? body.slice(0, 70) + '…' : body;
}

export const KIND_LABEL: Record<BlockKind, string> = {
  title: 'Title',
  subtitle: 'Subtitle',
  meta: 'Line',
  heading: 'Heading',
  para: 'Paragraph',
  clause: 'Clause',
  bullet: 'Bullet',
  center: 'Centered',
  note: 'Notice',
  sign: 'Signatures',
};
