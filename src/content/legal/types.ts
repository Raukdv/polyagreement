/**
 * Privacy policy and terms of use. Text can hold tokens that the page turns
 * into links: {email} (contact address), {privacy}, {terms}, {guide}.
 */
export type LegalSection = {
  id: string;
  title: string;
  paragraphs?: string[];
  items?: string[];
  /** Paragraphs after the list. */
  after?: string[];
};

export type LegalDocument = {
  metaTitle: string;
  title: string;
  intro: string;
  sections: LegalSection[];
};

export type LegalContent = {
  updatedLabel: string;
  /** Shown next to updatedLabel, for example "24 de diciembre de 2026". */
  updated: string;
  tocLabel: string;
  linkLabels: { privacy: string; terms: string; guide: string };
  privacy: LegalDocument;
  terms: LegalDocument;
};
