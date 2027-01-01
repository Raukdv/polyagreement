export const AGREEMENT_CATEGORIES = ["base", "negotiable", "non_negotiable", "boundary"] as const;
export type AgreementCategory = (typeof AGREEMENT_CATEGORIES)[number];

/** URL segment for each category (/[lang]/spaces/[spaceId]/[category]). */
const CATEGORY_SLUGS: Record<AgreementCategory, string> = {
  base: "base",
  negotiable: "negotiable",
  non_negotiable: "non-negotiable",
  boundary: "boundaries",
};

export function categorySlug(category: AgreementCategory): string {
  return CATEGORY_SLUGS[category];
}

/**
 * Link to one agreement from another page: its category with that agreement
 * shown first (?focus=) and scrolled to (#agreement-…).
 */
export function agreementHref(spaceHref: string, category: AgreementCategory, agreementId: string): string {
  return `${spaceHref}/${categorySlug(category)}?focus=${agreementId}#agreement-${agreementId}`;
}

export function categoryFromSlug(slug: string): AgreementCategory | null {
  return AGREEMENT_CATEGORIES.find((c) => CATEGORY_SLUGS[c] === slug) ?? null;
}

export const SPACE_KINDS = ["relationship", "professional", "other"] as const;
export type SpaceKind = (typeof SPACE_KINDS)[number];

/**
 * Relationship types of a space, as tags, grouped by the space kind they fit
 * best (any can be used). Same keys as the database check.
 */
export const RELATIONSHIP_TYPE_GROUPS = [
  { kind: "relationship", group: "monogamy", keys: ["monogamy", "monogamish"] },
  {
    kind: "relationship",
    group: "enm",
    keys: [
      "open",
      "polyamory",
      "hierarchical_poly",
      "non_hierarchical_poly",
      "kitchen_table_poly",
      "parallel_poly",
      "solo_poly",
      "polyfidelity",
      "relationship_anarchy",
      "swinging",
      "triad",
    ],
  },
  {
    kind: "relationship",
    group: "bonds",
    keys: ["friendship", "friends_with_benefits", "queerplatonic", "family", "coparenting", "cohabitation"],
  },
  {
    kind: "professional",
    group: "professional",
    keys: [
      "partnership",
      "cofounders",
      "employment",
      "freelance",
      "client_provider",
      "collaboration",
      "consulting",
      "mentorship",
      "team",
      "alliance",
      "agency",
      "volunteering",
    ],
  },
  {
    kind: "other",
    group: "other",
    keys: ["community", "association", "study_group", "shared_project", "neighbors", "care"],
  },
] as const;

export type RelationshipTypeGroup = (typeof RELATIONSHIP_TYPE_GROUPS)[number]["group"];
export type RelationshipType = (typeof RELATIONSHIP_TYPE_GROUPS)[number]["keys"][number];
export const RELATIONSHIP_TYPES = RELATIONSHIP_TYPE_GROUPS.flatMap((g) => g.keys) as RelationshipType[];

/** Neutral bond types between two members, grouped. Same keys as the database check. */
export const BOND_GROUPS = [
  {
    group: "affective",
    keys: [
      "partner",
      "nesting_partner",
      "anchor_partner",
      "comet_partner",
      "married",
      "engaged",
      "sexoaffective",
      "romantic",
      "sexual",
      "casual",
      "exploring",
      "ex_partner",
      "metamor",
    ],
  },
  {
    group: "friendship",
    keys: ["friends", "best_friends", "intimate_friends", "friends_with_benefits", "queerplatonic", "acquaintances"],
  },
  {
    group: "family",
    keys: [
      "parent_child",
      "siblings",
      "grandparent_grandchild",
      "extended_family",
      "in_laws",
      "coparents",
      "chosen_family",
      "guardianship",
    ],
  },
  { group: "living", keys: ["roommates", "neighbors", "caregiving"] },
  {
    group: "professional",
    keys: [
      "business_partners",
      "cofounders",
      "employment",
      "coworkers",
      "client_provider",
      "mentorship",
      "consulting",
      "collaboration",
      "investment",
      "contracting",
    ],
  },
] as const;

export type BondGroup = (typeof BOND_GROUPS)[number]["group"];
export type BondType = (typeof BOND_GROUPS)[number]["keys"][number];
export const BOND_TYPES = BOND_GROUPS.flatMap((g) => g.keys) as BondType[];

/**
 * At most 4 types per bond (the same person can be a partner and a business
 * partner, a sibling and a cofounder…); labels and names up to 40 characters
 * (database too).
 */
export const BOND_TYPES_MAX = 4;

/** Romantic or sexual bonds, past ones too. Not metamor: that's a partner's partner. */
export const INTIMATE_BONDS = [
  "partner",
  "nesting_partner",
  "anchor_partner",
  "comet_partner",
  "married",
  "engaged",
  "sexoaffective",
  "romantic",
  "sexual",
  "casual",
  "exploring",
  "ex_partner",
  "intimate_friends",
  "friends_with_benefits",
] as const satisfies readonly BondType[];

/**
 * Blood kin and guardianship: never in the same bond as an intimate type
 * (database too). In-laws, chosen family and co-parents are not kin here.
 */
export const KIN_BONDS = [
  "parent_child",
  "siblings",
  "grandparent_grandchild",
  "extended_family",
  "guardianship",
] as const satisfies readonly BondType[];

/** One person often has power over the other: a short note next to an intimate type, not a block. */
export const POWER_BONDS = ["employment", "mentorship", "caregiving"] as const satisfies readonly BondType[];

const has = (list: readonly BondType[], types: readonly BondType[]) => types.some((t) => list.includes(t));

/** True when the types mix an intimate bond with a kin one. */
export function bondTypesConflict(types: readonly BondType[]): boolean {
  return has(INTIMATE_BONDS, types) && has(KIN_BONDS, types);
}

/** Whether adding `key` to the chosen types would mix intimate and kin bonds. */
export function bondTypeBlocked(key: BondType, types: readonly BondType[]): boolean {
  if (types.includes(key)) return false;
  return bondTypesConflict([...types, key]);
}

/** Intimate bond plus a bond where one person usually has power over the other. */
export function bondTypesPowerGap(types: readonly BondType[]): boolean {
  return has(INTIMATE_BONDS, types) && has(POWER_BONDS, types);
}
export const BOND_TEXT_MAX = 40;

/** Bond between two members of a space (user_a < user_b). Visible to the whole space. */
export type MemberBond = {
  user_a: string;
  user_b: string;
  types: BondType[];
  label: string | null;
  /** How user_a calls user_b, and how user_b calls user_a. */
  name_by_a: string | null;
  name_by_b: string | null;
  updated_at: string;
};

/** Someone without an account, added to a space by a member. Name and short note only. */
export const EXTERNAL_PEOPLE_MAX = 30;
export const EXTERNAL_NAME_MAX = 40;
export const EXTERNAL_NOTE_MAX = 200;

/** A member's own bond with an external person. */
export type ExternalBond = {
  user_id: string;
  types: BondType[];
  /** How that member calls the external person. */
  name: string | null;
};

export type ExternalPerson = {
  id: string;
  name: string;
  note: string | null;
  created_by: string | null;
  bonds: ExternalBond[];
};

/**
 * How two agreements are linked, read from → to (database too):
 * origin = from comes from to; conditions = from conditions to; related = no direction.
 */
export const AGREEMENT_LINK_KINDS = ["origin", "conditions", "related"] as const;
export type AgreementLinkKind = (typeof AGREEMENT_LINK_KINDS)[number];

export type AgreementLink = {
  id: string;
  from_id: string;
  to_id: string;
  kind: AgreementLinkKind;
  created_by: string | null;
};

/** A link as read from one of its two agreements (see lib/links.ts). */
export const LINK_RELATIONS = ["comes_from", "gives_rise_to", "conditions", "conditioned_by", "related"] as const;
export type LinkRelation = (typeof LINK_RELATIONS)[number];

/** At most 5 tags per space, of which at most 3 custom, 40 characters each (database too). */
export const RELATIONSHIP_TYPES_MAX = 5;
export const CUSTOM_RELATIONSHIP_TYPES_MAX = 3;
export const RELATIONSHIP_TYPE_LABEL_MAX = 40;

export type ProfileSummary = {
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  /** Chosen avatar ("cat:teal"); null or missing = derived from the user id. */
  avatar?: string | null;
  /** Copy of their Google photo in the avatars bucket; shown instead of the animal when set. */
  photo_path?: string | null;
};

export type ProfileSettings = ProfileSummary & {
  id: string;
  preferred_language: "es" | "en";
  /** New email waiting for confirmation, if any. */
  pending_email: string | null;
  /** False for Google-only accounts: Profile offers to create a password. */
  has_password: boolean;
  /** Signed in with Google in the last few minutes (needed to create a password). */
  recent_google_sign_in: boolean;
  /** The account has a Google photo the app can copy. */
  google_photo: boolean;
};

export type SpaceSummary = {
  id: string;
  owner_id: string;
  name: string;
  description: string | null;
  kind: SpaceKind;
  relationship_types: RelationshipType[];
  custom_relationship_types: string[];
  /** Categories the space uses (at least one); the rest are hidden, not deleted. */
  categories: AgreementCategory[];
  /** Whether the space uses safe words (needs a category other than principles). */
  safeWordsEnabled: boolean;
  membersCount: number;
  /** Agreements of the categories in use. */
  agreementsCount: number;
};

export type SpaceMember = {
  user_id: string;
  role: "owner" | "member";
  profile: ProfileSummary | null;
};

export type AgreementParticipant = {
  user_id: string;
  profile: ProfileSummary | null;
};

/** Base agreements apply to the whole space; the rest involve specific people. */
export function takesParticipants(category: AgreementCategory): boolean {
  return category !== "base";
}

/** "What I need and how": negotiables, non-negotiables and limits (not principles). */
export function takesNeeds(category: AgreementCategory): boolean {
  return category !== "base";
}

/** Safe words can be linked to negotiables, non-negotiables and limits (not principles). */
export function takesSafeWords(category: AgreementCategory): boolean {
  return category !== "base";
}

export const SAFE_WORD_MAX = 60;
export const SAFE_WORD_DETAIL_MAX = 300;
export const SAFE_WORDS_MAX = 20;

/** A safe word of a space: the word and a short detail. */
export type SafeWord = {
  id: string;
  word: string;
  detail: string;
  created_by: string;
  created_at: string;
};

/** A safe word linked to an agreement. */
export type AgreementSafeWord = { safeWordId: string; createdBy: string | null };

/** Who sees an agreement: the whole space, or only its author and participants. */
export const AGREEMENT_VISIBILITIES = ["space", "involved"] as const;
export type AgreementVisibility = (typeof AGREEMENT_VISIBILITIES)[number];

export type AgreementNote = {
  id: string;
  agreement_id: string;
  author_id: string;
  body: string;
  is_private: boolean;
  created_at: string;
  updated_at: string;
  author: ProfileSummary | null;
};

/* ---------- Values on principles ---------- */

/** Fixed value catalog (labels in the dictionaries); same list as the database check. */
export const VALUE_CATALOG = [
  "honesty",
  "communication",
  "trust",
  "respect",
  "care",
  "empathy",
  "freedom",
  "consent",
  "equity",
  "commitment",
  "growth",
  "safety",
] as const;
export type ValueKey = (typeof VALUE_CATALOG)[number];

/** Most value tags per principle, custom tags per space, label length (database too). */
export const VALUE_TAGS_PER_PRINCIPLE = 6;
export const CUSTOM_VALUE_TAGS_MAX = 30;
export const VALUE_LABEL_MAX = 40;

/** A custom value tag created in a space. */
export type SpaceValueTag = { id: string; label: string; created_by: string | null };

/** A value on a principle: from the catalog or a custom tag of the space. */
export type AgreementValueTag = { id: string; catalog_key: ValueKey | null; custom_tag_id: string | null };

/** Filter/URL key of a value: the catalog key, or "c-" + the custom tag id. */
export function valueKeyOf(tag: Pick<AgreementValueTag, "catalog_key" | "custom_tag_id">): string {
  return tag.catalog_key ?? `c-${tag.custom_tag_id}`;
}

export const STANCES = ["share", "nuance", "disagree"] as const;
export type Stance = (typeof STANCES)[number];

export const STANCE_COMMENT_MAX = 500;

/** One person's stance on a principle. Visible to the whole space. */
export type PrincipleStance = { user_id: string; stance: Stance; comment: string | null; updated_at: string };

export type NegotiationStatus = "open" | "accepted" | "rejected" | "withdrawn";

export type NegotiationVote = {
  user_id: string;
  decision: "accept" | "reject";
  comment: string | null;
  created_at: string;
};

/** A proposal to change a negotiable agreement. Visible to its parties only. */
export type NegotiationRequest = {
  id: string;
  proposer_id: string;
  parent_id: string | null;
  proposed_title: string;
  proposed_description: string | null;
  /** Proposed "what I need and how" (the full new text; null = empty). */
  proposed_needs: string | null;
  reason: string | null;
  status: NegotiationStatus;
  created_at: string;
  resolved_at: string | null;
  votes: NegotiationVote[];
};

/** Only negotiable agreements can be negotiated. */
export function isNegotiable(category: AgreementCategory): boolean {
  return category === "negotiable";
}

/** An accepted negotiation: the agreement before and after. Visible to the whole space. */
export type NegotiationLogEntry = {
  id: string;
  agreement_id: string;
  agreement_title: string;
  proposer_id: string | null;
  old_title: string;
  old_description: string | null;
  old_needs: string | null;
  new_title: string;
  new_description: string | null;
  new_needs: string | null;
  accepted_by: string[];
  created_at: string;
};

export type Agreement = {
  id: string;
  space_id: string;
  author_id: string;
  category: AgreementCategory;
  title: string;
  description: string | null;
  /** "What I need and how" (not on principles). */
  needs: string | null;
  /** Principles are always "space". "involved": hidden even from the space owner when not involved. */
  visibility: AgreementVisibility;
  updated_at: string;
  author: ProfileSummary | null;
  /** People involved besides the author. Always empty for base agreements. */
  participants: AgreementParticipant[];
  /** Only the notes the current user may read (RLS). */
  notes: AgreementNote[];
  /** Latest negotiation request, if the current user is a party (RLS). */
  negotiation: NegotiationRequest | null;
  /** Principles only: their values and each person's stance. */
  valueTags: AgreementValueTag[];
  stances: PrincipleStance[];
  /** External people this agreement affects (not on principles). */
  externalIds: string[];
  /** Who confirmed the current text (author + people involved; cleared when it changes). */
  confirmedBy: string[];
  /** Safe words linked to it (not on principles). */
  safeWords: AgreementSafeWord[];
  /** Review date (YYYY-MM-DD), set by the author. */
  reviewOn: string | null;
  /** Negotiables only: on trial until the review date. */
  isTrial: boolean;
  /** The date arrived and the review is not finished (set by the database). */
  reviewPending: boolean;
};

/** A review date can be set from today up to this many days ahead (the database checks it too). */
export const REVIEW_MAX_DAYS = 730;

/** Principles and single-person agreements are not confirmed: their author marks the review as done. */
export function reviewedByAuthor(agreement: Pick<Agreement, "category" | "author_id" | "participants">): boolean {
  return agreement.category === "base" || agreementParties(agreement).length < 2;
}

/** Proposed: someone has not confirmed yet. Accepted: everyone did. Review: a change proposal is open. */
export type AgreementStatus = "proposed" | "accepted" | "review";

/** Author + people involved (the ones who confirm). */
export function agreementParties(agreement: {
  author_id: string;
  participants: Pick<AgreementParticipant, "user_id">[];
}): string[] {
  return [...new Set([agreement.author_id, ...agreement.participants.map((p) => p.user_id)])];
}

/** Status of an agreement, or null when there is nothing to confirm (principles, only the author). */
export function agreementStatus(
  agreement: Pick<Agreement, "category" | "author_id" | "confirmedBy"> & {
    participants: Pick<AgreementParticipant, "user_id">[];
    negotiation: Pick<NegotiationRequest, "status"> | null;
  },
): AgreementStatus | null {
  if (agreement.category === "base") return null;
  if (agreement.negotiation?.status === "open") return "review";
  const parties = agreementParties(agreement);
  if (parties.length < 2) return null;
  return parties.every((id) => agreement.confirmedBy.includes(id)) ? "accepted" : "proposed";
}

export const HISTORY_KINDS = [
  "initial",
  "created",
  "edited",
  "negotiated",
  "restored",
  "visibility",
  "participant_added",
  "participant_removed",
  "external_added",
  "external_removed",
  "link_added",
  "link_removed",
  "value_added",
  "value_removed",
  "confirmed",
  "accepted",
  "review_set",
  "review_cleared",
  "review_due",
  "reviewed",
  "safe_word_added",
  "safe_word_removed",
] as const;
export type AgreementHistoryKind = (typeof HISTORY_KINDS)[number];

/** Kinds that carry a full version of the text (can be restored). */
export const HISTORY_VERSION_KINDS: readonly AgreementHistoryKind[] = ["initial", "created", "edited", "negotiated", "restored"];

/** One change in an agreement's history (newest first). */
export type AgreementHistoryEvent = {
  id: string;
  kind: AgreementHistoryKind;
  createdAt: string;
  actorId: string | null;
  actor: ProfileSummary | null;
  /** Version after the change (content kinds). */
  title: string | null;
  description: string | null;
  needs: string | null;
  category: AgreementCategory | null;
  oldTitle: string | null;
  oldDescription: string | null;
  oldNeeds: string | null;
  oldCategory: AgreementCategory | null;
  visibility: AgreementVisibility | null;
  subjectId: string | null;
  subject: ProfileSummary | null;
  label: string | null;
  valueKey: string | null;
  relatedAgreementId: string | null;
  restoredFrom: string | null;
  /** Review events: the date and whether it was a trial. */
  reviewOn: string | null;
  trial: boolean | null;
};

export type SpaceDetail = Omit<SpaceSummary, "membersCount" | "agreementsCount"> & {
  members: SpaceMember[];
  /** Only the categories in use; see `hiddenCounts` for the rest. */
  agreements: Agreement[];
  /** Agreements kept in categories the space turned off, by category. */
  hiddenCounts: Partial<Record<AgreementCategory, number>>;
  /** Safe words kept while the space has them turned off. */
  hiddenSafeWords: number;
  /** Custom value tags of the space. */
  valueTags: SpaceValueTag[];
  bonds: MemberBond[];
  externals: ExternalPerson[];
  links: AgreementLink[];
  safeWords: SafeWord[];
};

/** Categories with safe words: every one but principles. */
export const SAFE_WORD_CATEGORIES: readonly AgreementCategory[] = ["negotiable", "non_negotiable", "boundary"];

/** Whether a set of categories can use safe words. */
export function allowsSafeWords(categories: readonly AgreementCategory[]): boolean {
  return categories.some((c) => SAFE_WORD_CATEGORIES.includes(c));
}

/** Categories as stored (any order, maybe unknown), cleaned and in display order; all when empty. */
export function spaceCategories(value: readonly string[] | null | undefined): AgreementCategory[] {
  const set = new Set(value ?? []);
  const list = AGREEMENT_CATEGORIES.filter((c) => set.has(c));
  return list.length > 0 ? list : [...AGREEMENT_CATEGORIES];
}

/** Pastel colours of space notes. */
export const NOTE_COLORS = ["yellow", "pink", "blue", "green", "violet", "orange"] as const;
export type NoteColor = (typeof NOTE_COLORS)[number];
export const SPACE_NOTE_MAX = 4000;
export const SPACE_NOTE_REPLY_MAX = 1000;
export const SPACE_NOTE_LINKS_MAX = 20;

export type SpaceNoteReply = { id: string; authorId: string; body: string; createdAt: string };

/** A space note the viewer can read (RLS). */
export type SpaceNote = {
  id: string;
  authorId: string;
  body: string;
  visibility: AgreementVisibility;
  color: NoteColor;
  pinned: boolean;
  createdAt: string;
  editedAt: string | null;
  /** People the author added (not the author). */
  participantIds: string[];
  /** Linked agreements (any; show only the ones the viewer can see). */
  agreementIds: string[];
  replies: SpaceNoteReply[];
};

/** Result returned by every Server Action used with useActionState. */
export type ActionState = {
  status: "idle" | "success" | "error";
  message?: string;
  /** Changes on every response so the client can react to repeated results. */
  id?: number;
};

export const initialActionState: ActionState = { status: "idle" };

export function displayName(profile: ProfileSummary | null | undefined): string {
  if (!profile) return "—";
  const full = [profile.first_name, profile.last_name].filter(Boolean).join(" ").trim();
  if (full) return full;
  return profile.email?.split("@")[0] ?? "—";
}

/** Sections with a step-by-step tutorial (walkthrough). */
export const TOUR_IDS = [
  "spaces",
  "spaceNew",
  "space",
  "category",
  "negotiated",
  "people",
  "map",
  "links",
  "values",
  "review",
  "templates",
  "invitations",
  "profile",
  "round",
  "safeWords",
  "notes",
] as const;
export type TourId = (typeof TOUR_IDS)[number];

/** Steps added to a section's tutorial, stored as seen under `key` (letters only, as the database checks). */
type TourRevision = { key: string; steps: readonly string[] };

/**
 * Steps added to each section's tutorial, oldest first. Whoever saw an
 * earlier version (the section id or an earlier key) gets a short "what's
 * new" with only the steps added since, once; whoever never saw it gets the
 * whole tutorial. Either way it is then stored as seen under the last key.
 * To add steps later, append a revision with a new key.
 */
export const TOUR_REVISIONS: Partial<Record<TourId, readonly TourRevision[]>> = {
  spaces: [{ key: "spacesTwo", steps: ["spacesPending"] }],
  space: [{ key: "spaceTwo", steps: ["spaceCategories", "spaceSafeWords", "spaceTools"] }],
  category: [
    {
      key: "categoryTwo",
      steps: [
        "agreement",
        "agreementStatus",
        "agreementReviewDate",
        "agreementHistory",
        "agreementTalk",
        "agreementLinks",
        "categoryNew",
      ],
    },
    { key: "categoryThree", steps: ["categorySearch"] },
  ],
  review: [
    { key: "reviewTwo", steps: ["reviewResults"] },
    { key: "reviewThree", steps: ["reviewFilters"] },
  ],
  profile: [
    { key: "profileTwo", steps: ["profileAvatar", "profilePassword", "profileDelete"] },
    { key: "profileThree", steps: ["profileData"] },
    { key: "profileFour", steps: ["profilePush"] },
  ],
};

/** Where a section's tutorial is stored as seen: its latest revision key, or its id. */
export function tourKey(id: TourId): string {
  return TOUR_REVISIONS[id]?.at(-1)?.key ?? id;
}

/**
 * What a section's tutorial shows on its own: nothing (the current version
 * was seen), "all" (never seen) or the steps added since the latest version
 * the person saw.
 */
export function tourAutoStart(id: TourId, seen: readonly string[]): "all" | string[] | null {
  const revisions = TOUR_REVISIONS[id] ?? [];
  const keys = [id, ...revisions.map((r) => r.key)];
  let last = -1;
  keys.forEach((key, index) => {
    if (seen.includes(key)) last = index;
  });
  if (last === keys.length - 1) return null;
  if (last === -1) return "all";
  return [...new Set(revisions.slice(last).flatMap((r) => r.steps))];
}

/** Every value that may be stored as seen. */
export const TOUR_KEYS: string[] = [
  ...TOUR_IDS,
  ...Object.values(TOUR_REVISIONS).flatMap((list) => list.map((r) => r.key)),
];

/** Tutorials already seen by the signed-in person, and whether they turned them off. */
export type TourState = { seen: string[]; off: boolean };

export const NOTIFICATION_TYPES = [
  "space_added",
  "agreement_added",
  "base_added",
  "note_added",
  "negotiation_requested",
  "negotiation_accepted",
  "negotiation_rejected",
  "reminder",
  "bond_updated",
  "agreement_linked",
  "participant_added",
  "participant_left",
  "participant_removed",
  "agreement_updated",
  "agreement_deleted",
  "note_deleted",
  "externals_changed",
  "values_changed",
  "negotiation_withdrawn",
  "invitation_accepted",
  "invitation_declined",
  "agreement_accepted",
  "space_transferred",
  "review_set",
  "review_cleared",
  "review_due",
  "round_started",
  "round_closed",
  "safe_word_added",
  "note_shared",
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

/** One notification, ready for the bell (names resolved, no emails). */
export type AppNotification = {
  id: string;
  type: NotificationType;
  spaceId: string;
  spaceName: string;
  agreementId: string | null;
  agreementTitle: string | null;
  agreementCategory: AgreementCategory | null;
  actorName: string | null;
  /** Extra text (custom reminder title). */
  detail: string | null;
  count: number;
  read: boolean;
  createdAt: string;
};

/** Something in one agreement that waits for the signed-in person ("Pending for you"). */
export type PendingItem = {
  agreementId: string;
  title: string;
  category: AgreementCategory;
  spaceId: string;
  spaceName: string;
  /** When it started waiting (newest first). */
  at: string;
};

/** Unread notes in one agreement, from the "note added" notices. */
export type PendingNotes = PendingItem & { notificationId: string; count: number };

export type PendingForMe = {
  /** Agreements whose current text still needs the person's "I agree". */
  confirm: PendingItem[];
  /** Open change proposals the person has not voted on yet. */
  vote: PendingItem[];
  notes: PendingNotes[];
  /** Principles and single-person agreements of the person whose review date arrived. */
  review: PendingItem[];
  /** Spaces with an open round where the person still has agreements to answer. */
  rounds: PendingRound[];
};

export type PendingRound = { spaceId: string; spaceName: string; left: number; at: string };

export type NotificationFeed = {
  unread: number;
  items: AppNotification[];
  /** Pending invitations to spaces addressed to the signed-in person. */
  invitations: number;
};

/** Pending invitation sent from a space (seen by its inviter and the space owner). */
export type SpaceInvitation = {
  id: string;
  kind: "email" | "link";
  /** Address typed by the inviter (email invitations only). */
  email: string | null;
  invitedBy: string;
  createdAt: string;
  expiresAt: string;
};

/** Email invitation addressed to the signed-in person. */
export type IncomingInvitation = {
  id: string;
  spaceId: string;
  spaceName: string;
  spaceKind: SpaceKind;
  inviterName: string | null;
  createdAt: string;
  expiresAt: string;
};

/** What an invitation link leads to (only usable links show the space). */
export type InviteLinkInfo =
  | { status: "valid"; spaceName: string; spaceKind: SpaceKind; inviterName: string | null; expiresAt: string }
  | { status: "already_member"; spaceId: string }
  | { status: "expired" | "used" | "cancelled" | "not_found" | "not_authenticated" };

export const REMINDER_FREQUENCIES = [7, 15, 30] as const;
export type ReminderFrequency = (typeof REMINDER_FREQUENCIES)[number];

/** The signed-in person's reminder for one space. */
export type SpaceReminder = {
  frequency_days: ReminderFrequency;
  /** Null: the default title ("Review agreements") in the reader's language. */
  title: string | null;
  /** Date (YYYY-MM-DD, UTC) of the next reminder. */
  next_run_on: string;
  last_sent_at: string | null;
};

export const REVIEW_ISSUE_TYPES = ["spelling", "clarity", "duplicate", "contradiction", "category"] as const;
export type ReviewIssueType = (typeof REVIEW_ISSUE_TYPES)[number];

/** Reviews a person can ask for in any rolling 24 hours (enforced in the database). */
export const REVIEWS_PER_DAY = 5;

/** A one-click correction of one field of one agreement. */
export type ReviewFix = {
  field: "title" | "details";
  /** The field as it was reviewed; the fix only applies while it is unchanged. */
  original: string;
  text: string;
};

export type ReviewIssue = {
  type: ReviewIssueType;
  /** Real agreement ids, already checked against the space. */
  agreementIds: string[];
  message: string;
  suggestion: string | null;
  /** Missing in reviews made before fixes existed. */
  fix?: ReviewFix | null;
};

/** A link between two agreements proposed by the AI review (stored as from → to with a kind). */
export type ReviewLinkSuggestion = {
  fromId: string;
  toId: string;
  kind: AgreementLinkKind;
  reason: string;
};

export type ReviewResult = {
  summary: string;
  issues: ReviewIssue[];
  /** Missing in reviews made before link suggestions existed. */
  links?: ReviewLinkSuggestion[];
  /** Agreements sent for review, and agreements in the space at that moment. */
  reviewed: number;
  total: number;
};

/** "Fix this agreement": the AI correction of one whole agreement. */
export type AgreementFix = {
  id: string;
  /** Hash of the agreement text it was made from; another hash means it changed. */
  content_hash: string;
  result: { agreementId: string; type: "spelling" | "clarity"; fixes: ReviewFix[] };
};

/** The signed-in person's latest finished review of a space. */
/** AI comparison of the stances on the principles. Ids are real agreement ids. */
export type ValuesComparison = {
  summary: string;
  shared: { agreementIds: string[]; message: string }[];
  differences: { agreementIds: string[]; message: string; question: string }[];
  /** Principles and stances sent. */
  principles: number;
  stances: number;
};

/* ---------- Guided review of a space ("Repaso de acuerdos") ---------- */

export const ROUND_ANSWERS = ["works", "talk", "obsolete"] as const;
export type RoundAnswerValue = (typeof ROUND_ANSWERS)[number];

/** Longest comment on an answer (the database checks it too). */
export const ROUND_COMMENT_MAX = 300;

export type RoundAnswer = {
  agreementId: string;
  userId: string;
  answer: RoundAnswerValue;
  comment: string | null;
  answeredAt: string;
};

export type SpaceRound = {
  id: string;
  startedBy: string | null;
  startedAt: string;
  closedAt: string | null;
  closedBy: string | null;
  closeReason: "manual" | "complete" | null;
  /** Only the answers on agreements the viewer can see (RLS). */
  answers: RoundAnswer[];
};

/** Who answers an agreement in a round: every member for principles, else the author and people involved. */
export function roundParties(
  agreement: Pick<Agreement, "category" | "author_id" | "participants">,
  memberIds: string[],
): string[] {
  if (agreement.category === "base") return memberIds;
  return agreementParties(agreement).filter((id) => memberIds.includes(id));
}

/** AI questions to prepare the conversation about one agreement. Only the person who asked sees them. */
export type ConversationMode = "proposal" | "review" | "trial_ended";

export type ConversationPrepResult = {
  agreementId: string;
  mode: ConversationMode;
  summary: string;
  questions: string[];
};

export type ConversationPrep = {
  content_hash: string;
  created_at: string;
  result: ConversationPrepResult;
};

/** An agreement is talked over with AI help only while a proposal is open or its review date arrived. */
export function conversationMode(agreement: Pick<Agreement, "negotiation" | "reviewPending" | "isTrial">): ConversationMode | null {
  if (agreement.negotiation?.status === "open") return "proposal";
  if (agreement.reviewPending) return agreement.isTrial ? "trial_ended" : "review";
  return null;
}

export type ValuesReview = {
  id: string;
  content_hash: string;
  created_at: string;
  result: ValuesComparison;
};

export type SpaceReview = {
  id: string;
  content_hash: string;
  lang: string;
  model: string | null;
  created_at: string;
  result: ReviewResult;
};

/** Most characters an agreement's details can have (form, actions, database). */
export const AGREEMENT_DETAILS_MAX = 4000;
/** Most characters of "what I need and how" (form, actions, database). */
export const AGREEMENT_NEEDS_MAX = 2000;
/**
 * Details up to this length go whole into a space AI review, so its fixes
 * apply directly. Longer details are sent cut, and fixing them takes a
 * separate "Fix this agreement" request (one more daily review).
 */
export const AI_DETAILS_LIMIT = 500;
