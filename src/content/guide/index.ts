import type { Locale } from "@/i18n/config";
import { en } from "./en";
import { es } from "./es";
import type { GuideContent } from "./types";

const GUIDES: Record<Locale, GuideContent> = { es, en };

/** Guide content for one language (kept out of the dictionaries: only the guide page loads it). */
export function getGuide(lang: Locale): GuideContent {
  return GUIDES[lang];
}

export { GUIDE_SOURCES, SOURCE_NUMBER, type GuideSourceKey } from "./sources";
export { GUIDE_SECTION_IDS, type GuideCard, type GuideContent, type GuideSection, type GuideSectionId } from "./types";
