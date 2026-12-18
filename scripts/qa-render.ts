/* npm run qa — renders every template for every country with sample data and flags text problems. */
import { ALL_TEMPLATES } from '../src/data';
import { COUNTRIES } from '../src/data/countries';
import { emptyDocState, renderDoc, sampleValues } from '../src/lib/engine';

const issues = new Map<string, Set<string>>();
const add = (kind: string, where: string) => {
  if (!issues.has(kind)) issues.set(kind, new Set());
  issues.get(kind)!.add(where);
};

let docs = 0;
let chars = 0;
for (const t of ALL_TEMPLATES) {
  for (const c of COUNTRIES) {
    const state = { ...emptyDocState(), values: sampleValues(t) };
    const blocks = renderDoc(t, state, c);
    docs++;
    for (const b of blocks) {
      for (const [field, txt] of [['text', b.text], ['lead', b.lead ?? ''], ['text2', b.text2 ?? '']] as const) {
        if (!txt) continue;
        chars += txt.length;
        const where = `${t.id}/${c.code}`;
        if (/\{\{|\}\}/.test(txt)) add('raw token left', where);
        if (/undefined|\bnull\b|NaN|\[object/.test(txt)) add('undefined/null text', where);
        if (/_{4,}/.test(txt)) add('blank line with sample data', `${where} (${field}: ${txt.slice(0, 60).replace(/\n/g, ' ')})`);
        if (/[^.]\.\.(?!\.)/.test(txt)) add('double period', `${where}: ${txt.match(/.{0,30}[^.]\.\.(?!\.).{0,10}/)?.[0]}`);
        if (/ {2,}/.test(txt.replace(/\n/g, ' '))) add('double space', `${where}: ${txt.match(/.{0,25} {2,}.{0,15}/)?.[0]}`);
        if (/ [,;:.]/.test(txt.replace(/\n/g, ' '))) add('space before punctuation', `${where}: ${txt.match(/.{0,25} [,;:.].{0,10}/)?.[0]}`);
        if (/\b[Aa] [AEIOUaeiou]\w+/.test(txt)) add('"a" before vowel', `${where}: ${txt.match(/.{0,20}\b[Aa] [AEIOUaeiou]\w+.{0,10}/)?.[0]}`);
        if (/\b[Aa]n [BCDFGJKLMNPQRSTVWXYZbcdfgjklmnpqrstvwxyz]\w+/.test(txt)) add('"an" before consonant', `${where}: ${txt.match(/.{0,20}\b[Aa]n [BCDFGJKLMNPQRSTVWXYZbcdfgjklmnpqrstvwxyz]\w+.{0,10}/)?.[0]}`);
      }
    }
  }
}
console.log(`Rendered ${docs} documents (${ALL_TEMPLATES.length} templates x ${COUNTRIES.length} countries), ${chars.toLocaleString()} characters.`);
if (issues.size === 0) console.log('QA CLEAN: no problems found');
else {
  for (const [k, v] of issues) {
    console.log(`\n${k}: ${v.size} occurrence(s)`);
    for (const w of [...v].slice(0, 6)) console.log('   ' + w);
  }
  process.exitCode = 1;
}
