import type { AgreementCategory, RelationshipType, SpaceKind } from "@/lib/types";

/**
 * Agreement templates: example agreements to start a space with. This file is
 * the structure shared by every language (which agreements, in which
 * category, and which spaces each template suits); the wording lives in
 * es.ts and en.ts, keyed the same way.
 */
export const TEMPLATE_GROUPS = ["relationships", "professional", "living", "community"] as const;
export type TemplateGroup = (typeof TEMPLATE_GROUPS)[number];

type TemplateMeta = {
  group: TemplateGroup;
  /** Space kinds it is suggested for when no tag matches. */
  kinds: readonly SpaceKind[];
  /** Space tags that make it a strong suggestion. */
  tags: readonly RelationshipType[];
  /** Agreement keys in display order, with their category. */
  items: Readonly<Record<string, AgreementCategory>>;
};

export const TEMPLATES = {
  couple: {
    group: "relationships",
    kinds: ["relationship"],
    tags: ["monogamy", "monogamish"],
    items: {
      honesty: "base",
      respect: "base",
      exclusivity: "negotiable",
      qualityTime: "negotiable",
      planChanges: "negotiable",
      review: "negotiable",
      expenses: "negotiable",
      noViolence: "non_negotiable",
      pause: "boundary",
      aloneTime: "boundary",
    },
  },
  open: {
    group: "relationships",
    kinds: ["relationship"],
    tags: ["open", "swinging", "monogamish"],
    items: {
      honesty: "base",
      noControl: "base",
      details: "negotiable",
      notice: "negotiable",
      sharedCircles: "negotiable",
      checkIn: "negotiable",
      repair: "negotiable",
      protection: "non_negotiable",
      informed: "non_negotiable",
      insecurity: "boundary",
    },
  },
  polycule: {
    group: "relationships",
    kinds: ["relationship"],
    tags: [
      "polyamory",
      "hierarchical_poly",
      "non_hierarchical_poly",
      "kitchen_table_poly",
      "parallel_poly",
      "solo_poly",
      "polyfidelity",
      "relationship_anarchy",
      "triad",
    ],
    items: {
      voice: "base",
      metamors: "base",
      calendar: "negotiable",
      time: "negotiable",
      metamorContact: "negotiable",
      monthly: "negotiable",
      repair: "negotiable",
      sexualHealth: "non_negotiable",
      noVeto: "non_negotiable",
      jealousy: "boundary",
    },
  },
  friendship: {
    group: "relationships",
    kinds: ["relationship"],
    tags: ["friendship", "friends_with_benefits", "queerplatonic"],
    items: {
      support: "base",
      confidence: "base",
      meetUp: "negotiable",
      expenses: "negotiable",
      cancelling: "negotiable",
      decisions: "non_negotiable",
      space: "boundary",
    },
  },
  team: {
    group: "professional",
    kinds: ["professional"],
    tags: ["team", "employment", "collaboration"],
    items: {
      earlyNews: "base",
      ideas: "base",
      expectations: "base",
      replies: "negotiable",
      weekly: "negotiable",
      availability: "negotiable",
      decisions: "negotiable",
      clientData: "non_negotiable",
      afterHours: "boundary",
    },
  },
  partners: {
    group: "professional",
    kinds: ["professional"],
    tags: ["partnership", "cofounders", "alliance"],
    items: {
      numbers: "base",
      project: "base",
      expectations: "base",
      roles: "negotiable",
      dedication: "negotiable",
      decisions: "negotiable",
      monthly: "negotiable",
      legal: "non_negotiable",
      spending: "non_negotiable",
      money: "boundary",
    },
  },
  clientProvider: {
    group: "professional",
    kinds: ["professional"],
    tags: ["client_provider", "freelance", "consulting", "agency"],
    items: {
      clarity: "base",
      time: "base",
      expectations: "base",
      scope: "negotiable",
      revisions: "negotiable",
      channel: "negotiable",
      deliveries: "negotiable",
      payments: "non_negotiable",
      confidentiality: "non_negotiable",
      weekends: "boundary",
    },
  },
  mentorship: {
    group: "professional",
    kinds: ["professional"],
    tags: ["mentorship"],
    items: {
      safe: "base",
      goalsOwner: "base",
      sessions: "negotiable",
      goals: "negotiable",
      feedback: "negotiable",
      confidential: "non_negotiable",
      notice: "boundary",
    },
  },
  roommates: {
    group: "living",
    kinds: ["relationship", "other"],
    tags: ["cohabitation"],
    items: {
      home: "base",
      rest: "base",
      cleaning: "negotiable",
      expenses: "negotiable",
      guests: "negotiable",
      quiet: "negotiable",
      rent: "non_negotiable",
      room: "boundary",
    },
  },
  coparenting: {
    group: "living",
    kinds: ["relationship"],
    tags: ["coparenting", "family"],
    items: {
      children: "base",
      respect: "base",
      schedule: "negotiable",
      communication: "negotiable",
      expenses: "negotiable",
      rules: "negotiable",
      bigDecisions: "non_negotiable",
      messengers: "boundary",
    },
  },
  familyCare: {
    group: "living",
    kinds: ["relationship", "other"],
    tags: ["care", "family"],
    items: {
      shared: "base",
      wishes: "base",
      shifts: "negotiable",
      expenses: "negotiable",
      monthly: "negotiable",
      medicalInfo: "non_negotiable",
      rest: "boundary",
    },
  },
  collective: {
    group: "community",
    kinds: ["other", "professional"],
    tags: ["community", "association", "volunteering"],
    items: {
      voices: "base",
      care: "base",
      decisions: "negotiable",
      assembly: "negotiable",
      rotation: "negotiable",
      harassment: "non_negotiable",
      accounts: "non_negotiable",
      notice: "boundary",
    },
  },
  studyGroup: {
    group: "community",
    kinds: ["other"],
    tags: ["study_group", "shared_project"],
    items: {
      together: "base",
      pace: "base",
      sessions: "negotiable",
      topics: "negotiable",
      materials: "negotiable",
      integrity: "non_negotiable",
      unprepared: "boundary",
    },
  },
  neighbors: {
    group: "community",
    kinds: ["other"],
    tags: ["neighbors"],
    items: {
      talk: "base",
      commonAreas: "base",
      noise: "negotiable",
      bookings: "negotiable",
      chat: "negotiable",
      meetings: "negotiable",
      security: "non_negotiable",
      direct: "boundary",
    },
  },
} as const satisfies Record<string, TemplateMeta>;

export type TemplateId = keyof typeof TEMPLATES;
export const TEMPLATE_IDS = Object.keys(TEMPLATES) as TemplateId[];

export type TemplateItemKey<T extends TemplateId> = keyof (typeof TEMPLATES)[T]["items"] & string;

/** Wording of every template in one language: each agreement key must be there. */
export type TemplateTexts = {
  groups: Record<TemplateGroup, string>;
  templates: {
    [T in TemplateId]: {
      name: string;
      summary: string;
      items: Record<TemplateItemKey<T>, { title: string; details: string }>;
    };
  };
};

/**
 * Templates that fit a space, best first: a matching tag weighs more than the
 * kind of space. Only the ones that fit at all, at most `limit`.
 */
export function suggestTemplates(kind: SpaceKind, tags: readonly RelationshipType[], limit = 3): TemplateId[] {
  const scored = TEMPLATE_IDS.map((id, order) => {
    const meta = TEMPLATES[id];
    const tagHits = (meta.tags as readonly RelationshipType[]).filter((tag) => tags.includes(tag)).length;
    const kindHit = (meta.kinds as readonly SpaceKind[]).includes(kind) ? 1 : 0;
    return { id, order, score: tagHits * 3 + kindHit };
  });
  return scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .slice(0, limit)
    .map((s) => s.id);
}
