import type { Locale } from "@/i18n/config";
import type { AgreementCategory } from "@/lib/types";
import { TEMPLATE_IDS, TEMPLATES, type TemplateGroup, type TemplateId, type TemplateTexts } from "./catalog";
import { en } from "./en";
import { es } from "./es";

export { TEMPLATE_GROUPS, TEMPLATE_IDS, suggestTemplates, type TemplateGroup, type TemplateId } from "./catalog";

const TEXTS: Record<Locale, TemplateTexts> = { es, en };

export type TemplateItemView = { key: string; category: AgreementCategory; title: string; details: string };
export type TemplateView = {
  id: TemplateId;
  group: TemplateGroup;
  name: string;
  summary: string;
  items: TemplateItemView[];
};

// Loose view of one template, so its items can be read by plain string keys.
type LooseText = { name: string; summary: string; items: Record<string, { title: string; details: string }> };

export function isTemplateId(value: string): value is TemplateId {
  return (TEMPLATE_IDS as string[]).includes(value);
}

/** One template in one language, items in display order. */
export function templateView(lang: Locale, id: TemplateId): TemplateView {
  const text = TEXTS[lang].templates[id] as LooseText;
  const meta = TEMPLATES[id];
  return {
    id,
    group: meta.group,
    name: text.name,
    summary: text.summary,
    items: Object.entries(meta.items as Record<string, AgreementCategory>).map(([key, category]) => ({
      key,
      category,
      title: text.items[key].title,
      details: text.items[key].details,
    })),
  };
}

export function templateViews(lang: Locale): TemplateView[] {
  return TEMPLATE_IDS.map((id) => templateView(lang, id));
}

export function templateGroupLabels(lang: Locale): Record<TemplateGroup, string> {
  return TEXTS[lang].groups;
}

/**
 * Agreements to insert for the chosen items of a template, in the given
 * language. Unknown keys are ignored, so nothing but template text gets in.
 */
export function templateRows(lang: Locale, id: TemplateId, keys: readonly string[]) {
  const chosen = new Set(keys);
  return templateView(lang, id).items.filter((item) => chosen.has(item.key));
}
