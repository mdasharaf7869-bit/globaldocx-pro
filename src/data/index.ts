import type { TemplateDef, CategoryId } from './types';
import { hrTemplates } from './templates/hr';
import { oilTemplates } from './templates/oil';
import { propertyTemplates } from './templates/property';
import { familyTemplates } from './templates/family';
import { bankingTemplates } from './templates/banking';
import { schoolTemplates } from './templates/school';
import { investTemplates } from './templates/invest';
import { immigrationTemplates } from './templates/immigration';
import { gulfTemplates } from './templates/gulf';
import { couplesTemplates } from './templates/couples';

export const ALL_TEMPLATES: TemplateDef[] = [
  ...hrTemplates,
  ...oilTemplates,
  ...propertyTemplates,
  ...familyTemplates,
  ...bankingTemplates,
  ...schoolTemplates,
  ...investTemplates,
  ...immigrationTemplates,
  ...gulfTemplates,
  ...couplesTemplates,
];

export const TEMPLATE_MAP: Record<string, TemplateDef> = ALL_TEMPLATES.reduce(
  (acc, t) => {
    acc[t.id] = t;
    return acc;
  },
  {} as Record<string, TemplateDef>
);

export function templatesByCategory(cat: CategoryId): TemplateDef[] {
  return ALL_TEMPLATES.filter((t) => t.category === cat);
}
