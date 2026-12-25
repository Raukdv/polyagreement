import type { Locale } from "@/i18n/config";
import { en } from "./en";
import { es } from "./es";
import type { LegalContent } from "./types";

const LEGAL: Record<Locale, LegalContent> = { es, en };

/** Privacy policy and terms for one language (only the legal pages load them). */
export function getLegal(lang: Locale): LegalContent {
  return LEGAL[lang];
}

/** Public contact for privacy and legal requests. */
export const CONTACT_EMAIL = "polyagreement.contacto@gmail.com";

/** A legal text with its tokens as plain words (for meta descriptions). */
export function plainLegalText(text: string, content: LegalContent): string {
  const words: Record<string, string> = { email: CONTACT_EMAIL, ...content.linkLabels };
  return text.replace(/\{([a-z]+)\}/g, (token, name: string) => words[name] ?? token);
}

export type { LegalContent, LegalDocument, LegalSection } from "./types";
