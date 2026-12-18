import type { BlockDef, CategoryId, FieldDef, TemplateDef } from '../types';

/* ---------- field helpers ---------- */
export const f = (key: string, label: string, sample: string, placeholder?: string, group?: string): FieldDef => ({
  key,
  label,
  type: 'text',
  sample,
  placeholder,
  group,
});
export const ta = (key: string, label: string, sample: string, placeholder?: string, group?: string): FieldDef => ({
  key,
  label,
  type: 'textarea',
  sample,
  placeholder,
  group,
});
export const d = (key: string, label: string, sample: string, group?: string): FieldDef => ({
  key,
  label,
  type: 'date',
  sample,
  group,
});
export const n = (key: string, label: string, sample: string, placeholder?: string, group?: string): FieldDef => ({
  key,
  label,
  type: 'number',
  sample,
  placeholder,
  group,
});
export const sel = (key: string, label: string, options: string[], sample: string, group?: string): FieldDef => ({
  key,
  label,
  type: 'select',
  sample,
  options,
  group,
});
export const em = (key: string, label: string, sample: string, group?: string): FieldDef => ({
  key,
  label,
  type: 'email',
  sample,
  group,
});
export const tel = (key: string, label: string, sample: string, group?: string): FieldDef => ({
  key,
  label,
  type: 'tel',
  sample,
  group,
});

/* ---------- block helpers ---------- */
export const title = (text: string): BlockDef => ({ kind: 'title', text });
export const sub = (text: string): BlockDef => ({ kind: 'subtitle', text });
export const meta = (text: string): BlockDef => ({ kind: 'meta', text });
export const h = (text: string): BlockDef => ({ kind: 'heading', text });
export const p = (text: string): BlockDef => ({ kind: 'para', text });
export const c = (lead: string, text: string): BlockDef => ({ kind: 'clause', lead, text });
export const cl = (text: string): BlockDef => ({ kind: 'clause', text });
export const b = (text: string): BlockDef => ({ kind: 'bullet', text });
export const center = (text: string): BlockDef => ({ kind: 'center', text });
export const note = (text: string): BlockDef => ({ kind: 'note', text });
export const sign = (left: string, right?: string): BlockDef => ({ kind: 'sign', text: left, text2: right });

/* ---------- template factory ---------- */
export interface TemplateInput {
  id: string;
  category: CategoryId;
  title: string;
  description: string;
  priceUSD: number;
  popular?: boolean;
  fields: FieldDef[];
  blocks: BlockDef[];
}

export const T = (input: TemplateInput): TemplateDef => ({ ...input });
