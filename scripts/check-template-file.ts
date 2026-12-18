/* Usage: npx tsx scripts/check-template-file.ts src/data/templates/hr.ts
   Validates every exported TemplateDef[] in the given file(s). */
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { COUNTRY_TOKENS } from '../src/data/tokens';
import type { TemplateDef } from '../src/data/types';

const VALID_KINDS = ['title', 'subtitle', 'meta', 'heading', 'para', 'clause', 'bullet', 'center', 'note', 'sign'];
const VALID_CATS = ['hr', 'oil', 'property', 'family', 'banking', 'school', 'invest', 'immigration', 'gulf', 'couples', 'invoice'];
const tokenRe = /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g;

export function checkTemplates(list: TemplateDef[], errors: string[]) {
  const seen = new Set<string>();
  for (const t of list) {
    const where = `[${t.id}]`;
    if (!/^[a-z0-9-]+$/.test(t.id)) errors.push(`${where} bad id`);
    if (seen.has(t.id)) errors.push(`${where} duplicate id`);
    seen.add(t.id);
    if (!VALID_CATS.includes(t.category)) errors.push(`${where} bad category ${t.category}`);
    if (!t.title || !t.description) errors.push(`${where} missing title/description`);
    if (typeof t.priceUSD !== 'number' || t.priceUSD < 0 || t.priceUSD > 9) errors.push(`${where} priceUSD out of range 0..9`);
    if (t.fields.length < 4) errors.push(`${where} needs at least 4 fields (has ${t.fields.length})`);
    if (t.blocks.length < 8) errors.push(`${where} needs at least 8 blocks (has ${t.blocks.length})`);
    if (t.blocks[0]?.kind !== 'title') errors.push(`${where} first block must be a title`);
    if (!t.blocks.some((b) => b.kind === 'sign')) errors.push(`${where} needs a sign block`);
    const keys = new Set<string>();
    for (const fl of t.fields) {
      if (!/^[a-zA-Z][a-zA-Z0-9_]*$/.test(fl.key)) errors.push(`${where} bad field key ${fl.key}`);
      if (keys.has(fl.key)) errors.push(`${where} duplicate field key ${fl.key}`);
      keys.add(fl.key);
      if (!fl.sample || !fl.sample.trim()) errors.push(`${where} field ${fl.key} has empty sample`);
      if (fl.type === 'select') {
        if (!fl.options || fl.options.length < 2) errors.push(`${where} select ${fl.key} needs options`);
        else if (!fl.options.includes(fl.sample)) errors.push(`${where} select ${fl.key} sample not in options`);
      }
      if (COUNTRY_TOKENS.includes(fl.key as never)) errors.push(`${where} field key ${fl.key} collides with a country token`);
    }
    const used = new Set<string>();
    for (const bl of t.blocks) {
      if (!VALID_KINDS.includes(bl.kind)) errors.push(`${where} bad block kind ${bl.kind}`);
      const texts = [bl.text, bl.text2 ?? '', bl.lead ?? ''];
      for (const tx of texts) {
        let m: RegExpExecArray | null;
        tokenRe.lastIndex = 0;
        while ((m = tokenRe.exec(tx))) {
          const k = m[1];
          used.add(k);
          if (!keys.has(k) && !COUNTRY_TOKENS.includes(k as never)) errors.push(`${where} unknown token {{${k}}}`);
        }
        if (/\{\{|\}\}/.test(tx.replace(tokenRe, ''))) errors.push(`${where} malformed braces in: ${tx.slice(0, 50)}`);
      }
      if (bl.kind !== 'sign' && !bl.text.trim()) errors.push(`${where} empty ${bl.kind} block`);
    }
    for (const k of keys) if (!used.has(k)) errors.push(`${where} field ${k} is never used in the body`);
  }
}

async function main() {
  const files = process.argv.slice(2);
  const errors: string[] = [];
  let total = 0;
  for (const file of files) {
    const mod = await import(pathToFileURL(resolve(file)).href);
    for (const [name, val] of Object.entries(mod)) {
      if (Array.isArray(val)) {
        checkTemplates(val as TemplateDef[], errors);
        total += val.length;
        console.log(`${file}: export ${name} -> ${val.length} templates`);
      }
    }
  }
  if (errors.length) {
    console.error(`\n${errors.length} PROBLEM(S):`);
    for (const e of errors) console.error(' - ' + e);
    process.exit(1);
  }
  console.log(`OK: ${total} templates valid`);
}

if (process.argv[1] && process.argv[1].includes('check-template-file')) void main();
