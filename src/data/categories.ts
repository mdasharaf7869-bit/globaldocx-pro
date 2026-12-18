import type { CategoryId } from './types';

export interface CategoryInfo {
  id: CategoryId;
  emoji: string;
  label: string;
  short: string;
  blurb: string;
}

export const CATEGORIES: CategoryInfo[] = [
  { id: 'hr', emoji: '🏢', label: 'MNC & Corporate HR', short: 'Corporate HR', blurb: 'Offer letters, contracts, NDAs, SLAs and HR notices for companies of every size.' },
  { id: 'oil', emoji: '🛢️', label: 'Oil, Gas & Energy', short: 'Oil & Gas', blurb: 'Rig rotation contracts, HSE undertakings, crude supply, equipment lease and drilling services.' },
  { id: 'property', emoji: '🏠', label: 'Public, Property & Real Estate', short: 'Property', blurb: 'Leases, sale agreements, powers of attorney, handover letters, notices and affidavits.' },
  { id: 'family', emoji: '💍', label: 'Marriage, Divorce & Adoption', short: 'Family', blurb: 'Divorce settlements, custody, prenuptial agreements, adoption consent and marriage affidavits.' },
  { id: 'banking', emoji: '🏦', label: 'Banking, Loans & Finance', short: 'Banking', blurb: 'Loan agreements, promissory notes, settlement plans, bank letters and payment demand notices.' },
  { id: 'school', emoji: '🎓', label: 'School, College & Academic', short: 'Academic', blurb: 'Free and budget-priced letters for students, parents and institutions.' },
  { id: 'invest', emoji: '📈', label: 'Share Market & Investment', short: 'Investment', blurb: 'Funding agreements, share transfers, partnership deeds, nominee claims and joint ventures.' },
  { id: 'immigration', emoji: '✈️', label: 'Immigration, Visa & Expats', short: 'Immigration', blurb: 'Invitation letters, employer NOCs, support affidavits, work permit requests and expat contracts.' },
  { id: 'gulf', emoji: '🇦🇪', label: 'Gulf & Middle East Hub', short: 'Gulf Hub', blurb: 'NOCs, MOAs, tenancy contracts, POAs, remittance declarations and end-of-service letters for the GCC.' },
  { id: 'couples', emoji: '💌', label: 'Couples, Love & Relationship', short: 'Love & Couples', blurb: 'Heartfelt letters, vows and invitations, plus practical cohabitation, visa-statement and pet-custody documents.' },
  { id: 'invoice', emoji: '🧾', label: 'Free Global Invoice Maker', short: 'Invoice', blurb: 'Create clean invoices in any of 50 currencies and download a PDF instantly. Always free.' },
];

export const CATEGORY_MAP: Record<CategoryId, CategoryInfo> = CATEGORIES.reduce(
  (acc, c) => {
    acc[c.id] = c;
    return acc;
  },
  {} as Record<CategoryId, CategoryInfo>
);
