import type { AgreementCategory } from "@/lib/types";
import type { GuideSourceKey } from "./sources";

export const GUIDE_SECTION_IDS = ["agreements", "enm", "professional", "communication"] as const;
export type GuideSectionId = (typeof GUIDE_SECTION_IDS)[number];

export type GuideCard = {
  title: string;
  /** Always visible: the key idea in one or two sentences. */
  summary: string;
  example?: string;
  /** Shown under "Read more", one item per paragraph. */
  more?: string[];
  sources?: GuideSourceKey[];
  /** Colors the card like an agreement category. */
  category?: AgreementCategory;
};

export type GuideSection = {
  id: GuideSectionId;
  title: string;
  intro: string;
  cards: GuideCard[];
};

export type GuideContent = {
  metaTitle: string;
  eyebrow: string;
  title: string;
  intro: string;
  tocLabel: string;
  readMore: string;
  exampleLabel: string;
  sourcesLabel: string;
  sourcesTitle: string;
  sourcesIntro: string;
  disclaimerTitle: string;
  disclaimer: string;
  ctaTitle: string;
  ctaText: string;
  ctaButton: string;
  backToTop: string;
  sections: GuideSection[];
};
