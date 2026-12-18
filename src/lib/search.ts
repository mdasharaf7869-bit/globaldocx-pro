import { ALL_TEMPLATES } from '../data';
import { CATEGORY_MAP } from '../data/categories';
import type { CategoryId } from '../data/types';

export interface SearchHit {
  id: string;
  title: string;
  description: string;
  category: CategoryId;
  priceUSD: number;
  isInvoice?: boolean;
}

export const INVOICE_HIT: SearchHit = {
  id: 'invoice',
  title: 'Free Global Invoice Maker',
  description: 'Create a clean invoice in any of 50 currencies and download a PDF instantly.',
  category: 'invoice',
  priceUSD: 0,
  isInvoice: true,
};

const SYNONYMS: Record<string, string[]> = {
  rent: ['lease', 'tenancy', 'rental'],
  rental: ['lease', 'tenancy'],
  tenancy: ['lease', 'rent'],
  lease: ['rent', 'tenancy'],
  nda: ['non-disclosure', 'confidentiality'],
  confidentiality: ['non-disclosure', 'nda'],
  poa: ['power', 'attorney'],
  contract: ['agreement'],
  agreement: ['contract'],
  job: ['employment', 'offer', 'appointment'],
  salary: ['employment', 'offer'],
  resign: ['resignation', 'relieving'],
  resignation: ['relieving', 'end-of-service'],
  gratuity: ['end-of-service'],
  eosb: ['end-of-service', 'gratuity'],
  divorce: ['separation', 'custody', 'alimony'],
  marriage: ['wedding', 'spouse'],
  wedding: ['marriage', 'vows', 'invitation'],
  love: ['romantic', 'anniversary', 'proposal'],
  loan: ['promissory', 'mortgage', 'debt'],
  mortgage: ['home loan'],
  cheque: ['check', 'bounce', 'payment demand'],
  check: ['cheque'],
  visa: ['immigration', 'sponsorship', 'invitation', 'noc'],
  noc: ['no objection', 'employer'],
  student: ['school', 'college', 'bonafide'],
  school: ['student', 'bonafide', 'leave'],
  shares: ['share', 'investment', 'equity'],
  stock: ['share', 'investment'],
  oil: ['petroleum', 'crude', 'drilling', 'rig'],
  gas: ['petroleum', 'drilling'],
  offshore: ['rig', 'rotational'],
  bill: ['invoice'],
  invoice: ['bill'],
  affidavit: ['declaration', 'sworn'],
  eviction: ['vacate', 'notice'],
  property: ['real estate', 'house', 'flat', 'plot'],
  house: ['property', 'flat'],
};

const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}\s-]/gu, ' ');

interface Indexed {
  hit: SearchHit;
  title: string;
  hay: string;
}

const INDEX: Indexed[] = [INVOICE_HIT, ...ALL_TEMPLATES].map((t) => {
  const hit: SearchHit =
    'isInvoice' in t
      ? (t as SearchHit)
      : { id: t.id, title: t.title, description: (t as (typeof ALL_TEMPLATES)[number]).description, category: (t as (typeof ALL_TEMPLATES)[number]).category, priceUSD: (t as (typeof ALL_TEMPLATES)[number]).priceUSD };
  const cat = CATEGORY_MAP[hit.category];
  return {
    hit,
    title: norm(hit.title),
    hay: norm(`${hit.title} ${hit.description} ${cat.label} ${hit.id.replace(/-/g, ' ')}`),
  };
});

export function searchTemplates(query: string, limit = 40): SearchHit[] {
  const q = norm(query).trim();
  if (q.length < 2) return [];
  const terms = q.split(/\s+/).filter(Boolean);
  const scored: { hit: SearchHit; score: number }[] = [];
  for (const it of INDEX) {
    let score = 0;
    let ok = true;
    for (const term of terms) {
      const alts = [term, ...(SYNONYMS[term] ?? [])];
      let best = 0;
      alts.forEach((a, idx) => {
        const w = idx === 0 ? 1 : 0.55;
        if (it.title.startsWith(a)) best = Math.max(best, 10 * w);
        else if (it.title.includes(a)) best = Math.max(best, 7 * w);
        else if (it.hay.includes(a)) best = Math.max(best, 3 * w);
      });
      if (best === 0) {
        ok = false;
        break;
      }
      score += best;
    }
    if (ok) scored.push({ hit: it.hit, score });
  }
  scored.sort((a, b) => b.score - a.score || a.hit.title.localeCompare(b.hit.title));
  return scored.slice(0, limit).map((s) => s.hit);
}
