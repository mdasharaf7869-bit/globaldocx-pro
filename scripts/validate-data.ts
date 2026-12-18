/* npm run validate  — checks every template + country for consistency. */
import { ALL_TEMPLATES } from '../src/data';
import { COUNTRIES } from '../src/data/countries';
import { CATEGORIES } from '../src/data/categories';
import { checkTemplates } from './check-template-file';

const errors: string[] = [];
checkTemplates(ALL_TEMPLATES, errors);

const ids = new Set(ALL_TEMPLATES.map((t) => t.id));
if (COUNTRIES.length !== 50) errors.push(`expected 50 countries, got ${COUNTRIES.length}`);
const codes = new Set<string>();
for (const c of COUNTRIES) {
  if (codes.has(c.code)) errors.push(`duplicate country ${c.code}`);
  codes.add(c.code);
  for (const k of ['name', 'flag', 'currency', 'symbol', 'law', 'court', 'privacyLaw', 'privacyNote', 'stampNote', 'refundNote'] as const) {
    if (!c[k] || !String(c[k]).trim()) errors.push(`[${c.code}] empty ${k}`);
  }
  if (!(c.rate > 0)) errors.push(`[${c.code}] bad rate`);
  if (!/^\p{Regional_Indicator}{2}$/u.test(c.flag)) errors.push(`[${c.code}] flag is not a regional-indicator pair`);
  for (const k of ['affidavit', 'lease', 'lawyer', 'notary'] as const) if (!c.terms[k]) errors.push(`[${c.code}] missing term ${k}`);
  if (c.topDocs.length < 6) errors.push(`[${c.code}] needs >=6 topDocs`);
  for (const id of c.topDocs) if (!ids.has(id)) errors.push(`[${c.code}] topDoc ${id} does not exist`);
}

const catCount: Record<string, number> = {};
for (const t of ALL_TEMPLATES) catCount[t.category] = (catCount[t.category] ?? 0) + 1;
for (const cat of CATEGORIES) {
  if (cat.id === 'invoice') continue;
  if (!catCount[cat.id]) errors.push(`category ${cat.id} has no templates`);
}

console.log('Templates per category:', catCount);
console.log(`Total templates: ${ALL_TEMPLATES.length}, countries: ${COUNTRIES.length}, free: ${ALL_TEMPLATES.filter((t) => t.priceUSD === 0).length}`);
if (errors.length) {
  console.error(`\n${errors.length} PROBLEM(S):`);
  for (const e of errors) console.error(' - ' + e);
  process.exit(1);
}
console.log('ALL DATA VALID');
