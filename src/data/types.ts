export type CategoryId =
  | 'hr'
  | 'oil'
  | 'property'
  | 'family'
  | 'banking'
  | 'school'
  | 'invest'
  | 'immigration'
  | 'gulf'
  | 'couples'
  | 'invoice';

export type FieldType = 'text' | 'textarea' | 'date' | 'number' | 'select' | 'email' | 'tel';

export interface FieldDef {
  key: string;
  label: string;
  type: FieldType;
  sample: string;
  placeholder?: string;
  options?: string[];
  /** Small heading that groups consecutive fields in the form */
  group?: string;
}

/**
 * title     - big centred document title
 * subtitle  - centred smaller line under the title
 * meta      - small left-aligned line (date, reference, "To:" lines)
 * heading   - bold section heading
 * para      - justified paragraph
 * clause    - auto-numbered clause (bold optional lead-in + text)
 * bullet    - bulleted line
 * center    - centred paragraph (invitations, vows)
 * note      - boxed notice
 * sign      - signature block (text = left label, text2 = right label, optional)
 */
export type BlockKind =
  | 'title'
  | 'subtitle'
  | 'meta'
  | 'heading'
  | 'para'
  | 'clause'
  | 'bullet'
  | 'center'
  | 'note'
  | 'sign';

export interface BlockDef {
  kind: BlockKind;
  text: string;
  lead?: string;
  text2?: string;
}

export interface TemplateDef {
  id: string;
  category: CategoryId;
  title: string;
  description: string;
  /** Base price in USD. 0 = free. */
  priceUSD: number;
  popular?: boolean;
  fields: FieldDef[];
  blocks: BlockDef[];
}

/** A block inside a user's working document */
export interface DocBlock {
  id: string;
  kind: BlockKind;
  text: string;
  lead?: string;
  text2?: string;
  /** true once the user typed their own text (or added the block) */
  custom?: boolean;
}

export interface Country {
  code: string;
  name: string;
  flag: string;
  currency: string;
  symbol: string;
  /** Units of local currency per 1 USD (built-in fallback; live rates from open.er-api.com override it at runtime) */
  rate: number;
  region: 'North America' | 'Europe & UK' | 'Middle East (Gulf)' | 'Asia-Pacific' | 'Africa & South America';
  /** Law / jurisdiction phrase used in "Governing Law" clauses */
  law: string;
  /** Courts phrase used in jurisdiction clauses */
  court: string;
  privacyLaw: string;
  privacyNote: string;
  stampNote: string;
  refundNote: string;
  /** Local legal terminology. Available in templates as {{affidavit}}, {{lease}}, {{lawyer}}, {{notary}} */
  terms: { affidavit: string; lease: string; lawyer: string; notary: string };
  /** Template ids shown in "Most Required Documents" */
  topDocs: string[];
}
